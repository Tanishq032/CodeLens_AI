import { env } from '../config/env.js';
import { logger } from '../config/logger.js';
import { prisma } from '../config/database.js';
import { ANALYSIS_QUEUE_NAME, AnalysisJobData } from '../services/queue.service.js';
import { githubService } from '../services/github.service.js';
import { pluginRegistry } from '../plugins/registry.js';
import { AnalysisContext, InputType } from '../plugins/types.js';
import { isRedisMockActive } from '../config/redis.js';
import { Worker as MockWorker, MockRedis } from '../config/redis-mock.js';
import { Worker as RealWorker, Job } from 'bullmq';
import Redis from 'ioredis';

let WorkerClass: any = RealWorker;
let connection: any;

if (isRedisMockActive()) {
  logger.info('AnalysisWorker: using MockWorker and MockRedis');
  WorkerClass = MockWorker;
  connection = new MockRedis();
} else {
  connection = new Redis(env.REDIS_URL, {
    maxRetriesPerRequest: null,
  });
}

export const analysisWorker = new WorkerClass(
  ANALYSIS_QUEUE_NAME,
  async (job: Job<AnalysisJobData>) => {
    const { analysisId, repositoryId, url, depth, requestedPlugins } = job.data;
    logger.info({ analysisId, repositoryId, url }, 'Starting analysis job');

    try {
      // 1. Update status to PROCESSING
      await prisma.analysis.update({
        where: { id: analysisId },
        data: { status: 'PROCESSING' },
      });

      // 2. Parse GitHub URL
      const repoInfo = githubService.parseUrl(url);
      if (!repoInfo) {
        throw new Error('Invalid GitHub URL');
      }

      // 3. Fetch Repository Data
      const metadata = await githubService.getRepoMetadata(repoInfo.owner, repoInfo.repo);
      const tree = await githubService.getRepoTree(repoInfo.owner, repoInfo.repo, metadata.default_branch);

      // Determine scope and fetch files based on depth
      // For MVP, if it's a repo url, we'll fetch up to 10 prominent files (index.ts, main.ts, App.tsx, etc.)
      const prominentFileRegex = /\.(ts|tsx|js|jsx|py|go|java)$/i;
      const targetFiles = tree
        .filter(t => t.type === 'blob' && prominentFileRegex.test(t.path))
        .sort((a, b) => (a.path.length - b.path.length)) // Prioritize root files
        .slice(0, depth === 'DEEP' ? 50 : depth === 'STANDARD' ? 10 : 3);

      const files = [];
      for (const t of targetFiles) {
        try {
          const content = await githubService.getFileContent(repoInfo.owner, repoInfo.repo, t.path);
          files.push({
            path: t.path,
            content,
            language: t.path.split('.').pop() || 'text',
            size: t.size || 0,
          });
        } catch (e) {
          logger.warn({ path: t.path }, 'Failed to fetch file content during analysis');
        }
      }

      // 4. Build Analysis Context
      const context: AnalysisContext = {
        scope: 'REPO' as InputType,
        depth,
        repository: {
          name: metadata.name,
          owner: metadata.owner.login,
          fullName: metadata.full_name,
          description: metadata.description || undefined,
          languages: {}, // Would fetch from /languages endpoint
          defaultBranch: metadata.default_branch,
          fileTree: tree.map(t => ({
            name: t.path.split('/').pop() || t.path,
            path: t.path,
            type: t.type === 'blob' ? 'file' : 'directory',
            size: t.size,
          })),
        },
        files,
      };

      // 5. Execute Plugins
      const results = await pluginRegistry.executeAll(context, requestedPlugins.length > 0 ? requestedPlugins : undefined);

      // 6. Save Results to Database
      for (const res of results) {
        await prisma.explanationResult.create({
          data: {
            analysisId,
            techniqueId: res.techniqueId,
            techniqueName: res.techniqueName,
            content: JSON.stringify(res.content), // SQLite requires String
            renderType: res.renderType,
            confidence: res.confidence || 0,
            processingTimeMs: res.processingTimeMs || 0,
          },
        });
      }

      // 7. Save file tree to repository
      await prisma.repository.update({
        where: { id: repositoryId },
        data: { fileTree: JSON.stringify(context.repository.fileTree) },
      });

      // 8. Update status to COMPLETED
      await prisma.analysis.update({
        where: { id: analysisId },
        data: { status: 'COMPLETED' },
      });

      logger.info({ analysisId }, 'Analysis job completed successfully');
      return { success: true, resultCount: results.length };

    } catch (error: any) {
      logger.error({ analysisId, error: error.message }, 'Analysis job failed');
      
      await prisma.analysis.update({
        where: { id: analysisId },
        data: { 
          status: 'FAILED',
          error: error.message || 'Unknown error occurred during analysis',
        },
      });

      throw error;
    }
  },
  {
    connection,
    concurrency: env.QUEUE_CONCURRENCY,
  }
);

analysisWorker.on('failed', (job, err) => {
  if (job) {
    logger.error({ jobId: job.id, err: err.message }, 'Job failed');
  }
});
