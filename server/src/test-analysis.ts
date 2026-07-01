import { prisma } from './config/database';
import { githubService } from './services/github.service';
import { pluginRegistry } from './plugins/registry';
import { initializePlugins } from './plugins/index';
import { AnalysisContext, InputType } from './plugins/types';
import { logger } from './config/logger';

async function runTest() {
  initializePlugins();
  console.log('Fetching metadata from GitHub...');
  const url = 'https://github.com/octocat/Hello-World';
  const depth = 'STANDARD';
  const requestedPlugins = ['natural-language-summary'];
  
  const metadata = await githubService.getRepoMetadata('octocat', 'Hello-World');
  const tree = await githubService.getRepoTree('octocat', 'Hello-World', metadata.default_branch);

  const user = await prisma.user.findFirst();
  if (!user) throw new Error('No user found');
  
  const repo = await prisma.repository.upsert({
    where: { githubUrl: url },
    update: {},
    create: {
      githubUrl: url,
      name: metadata.name,
      owner: metadata.owner.login,
      fullName: metadata.full_name,
      userId: user.id
    }
  });

  const analysis = await prisma.analysis.create({
    data: {
      repositoryId: repo.id,
      userId: user.id,
      scope: 'REPO',
      status: 'PROCESSING',
      depth: 'STANDARD'
    }
  });

  const analysisId = analysis.id;

  const targetFiles = tree
    .filter(t => t.type === 'blob')
    .sort((a, b) => (a.path.length - b.path.length))
    .slice(0, 3); // Just 3 files for testing

  const files = [];
  for (const t of targetFiles) {
    const content = await githubService.getFileContent('octocat', 'Hello-World', t.path);
    files.push({
      path: t.path,
      content,
      language: t.path.split('.').pop() || 'text',
      size: t.size || 0,
    });
  }

  const context: AnalysisContext = {
    scope: 'REPO' as InputType,
    depth: depth as any,
    repository: {
      name: metadata.name,
      owner: metadata.owner.login,
      fullName: metadata.full_name,
      languages: {},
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

  console.log('Executing plugins via OpenRouter Gemma model...');
  const results = await pluginRegistry.executeAll(context, requestedPlugins);

  console.log('--- ANALYSIS RESULTS ---');
  console.log(JSON.stringify(results, null, 2));
  
  // Save to DB
  for (const res of results) {
    await prisma.explanationResult.create({
      data: {
        analysisId,
        techniqueId: res.techniqueId,
        techniqueName: res.techniqueName,
        content: JSON.stringify(res.content),
        renderType: res.renderType,
        confidence: res.confidence || 0,
        processingTimeMs: res.processingTimeMs || 0,
      },
    });
  }

  await prisma.analysis.update({
    where: { id: analysisId },
    data: { status: 'COMPLETED' },
  });

  console.log('Saved successfully to SQLite DB!');
}

runTest().catch(console.error).finally(() => process.exit(0));
