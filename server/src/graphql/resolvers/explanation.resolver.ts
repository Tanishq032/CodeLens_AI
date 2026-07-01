import { GraphQLContext } from '../context.js';
import { AuthenticationError, NotFoundError, ValidationError } from '../../utils/errors.js';
import { parseGitHubUrl, isValidGitHubUrl } from '../../utils/github-api.js';
import { queueService } from '../../services/queue.service.js';

export const explanationResolvers = {
  Query: {
    analysis: async (_: any, args: { id: string }, context: GraphQLContext) => {
      const analysis = await context.prisma.analysis.findUnique({
        where: { id: args.id },
        include: {
          repository: true,
          results: {
            orderBy: { createdAt: 'asc' },
          },
        },
      });

      if (!analysis) throw new NotFoundError('Analysis', args.id);
      return analysis;
    },

    recentAnalyses: async (_: any, args: { limit?: number }, context: GraphQLContext) => {
      if (!context.user) throw new AuthenticationError();

      return context.prisma.analysis.findMany({
        where: { userId: context.user.userId },
        orderBy: { createdAt: 'desc' },
        take: args.limit || 10,
        include: {
          repository: true,
          results: true,
        },
      });
    },

    availableTechniques: async () => {
      // Return all registered explanation techniques
      return [
        {
          id: 'natural-language-summary',
          name: 'Natural Language Summary',
          description: 'LLM-generated plain-English explanation of purpose, logic, and patterns',
          supportedInputTypes: ['FILE', 'SNIPPET', 'REPO', 'MODULE'],
          renderType: 'TEXT',
          priority: 'P0',
        },
        {
          id: 'architecture-diagram',
          name: 'Architecture Diagram',
          description: 'Auto-generated system architecture showing modules, services, and boundaries',
          supportedInputTypes: ['REPO', 'MODULE'],
          renderType: 'DIAGRAM',
          priority: 'P0',
        },
        {
          id: 'call-graph',
          name: 'Call Graph Visualization',
          description: 'Interactive directed graph of function/method call relationships',
          supportedInputTypes: ['FILE', 'REPO', 'MODULE'],
          renderType: 'INTERACTIVE',
          priority: 'P0',
        },
        {
          id: 'data-flow',
          name: 'Data Flow Diagram',
          description: 'Traces how data is created, transformed, and consumed across the codebase',
          supportedInputTypes: ['FILE', 'REPO', 'MODULE'],
          renderType: 'DIAGRAM',
          priority: 'P0',
        },
        {
          id: 'dependency-map',
          name: 'Dependency Map',
          description: 'Visual map of all internal and external dependencies with version info',
          supportedInputTypes: ['REPO', 'MODULE'],
          renderType: 'INTERACTIVE',
          priority: 'P0',
        },
        {
          id: 'annotated-code',
          name: 'Annotated Code View',
          description: 'Inline AI-generated annotations explaining each logical block within the code',
          supportedInputTypes: ['FILE', 'SNIPPET'],
          renderType: 'MIXED',
          priority: 'P0',
        },
      ];
    },
  },

  Mutation: {
    analyzeRepository: async (
      _: any,
      args: { input: { githubUrl: string; depth?: string; techniques?: string[] } },
      context: GraphQLContext
    ) => {
      if (!context.user) throw new AuthenticationError();

      const { githubUrl, depth = 'STANDARD', techniques } = args.input;

      if (!isValidGitHubUrl(githubUrl)) {
        throw new ValidationError('Invalid GitHub URL');
      }

      const parsed = parseGitHubUrl(githubUrl);
      if (!parsed) throw new ValidationError('Could not parse GitHub URL');

      // Get user's GitHub token
      const user = await context.prisma.user.findUnique({
        where: { id: context.user.userId },
      });

      const normalizedUrl = `https://github.com/${parsed.owner}/${parsed.repo}`;

      // Upsert repository
      let repository = await context.prisma.repository.upsert({
        where: { githubUrl: normalizedUrl },
        update: { lastAnalyzedAt: new Date() },
        create: {
          githubUrl: normalizedUrl,
          name: parsed.repo,
          owner: parsed.owner,
          fullName: `${parsed.owner}/${parsed.repo}`,
          userId: context.user.userId,
        },
      });

      // Fetch GitHub metadata if we have a token
      if (user?.githubToken) {
        try {
          const response = await fetch(
            `https://api.github.com/repos/${parsed.owner}/${parsed.repo}`,
            {
              headers: {
                Authorization: `Bearer ${user.githubToken}`,
                Accept: 'application/vnd.github.v3+json',
              },
            }
          );

          if (response.ok) {
            const githubRepo = await response.json() as any;

            // Fetch languages
            const langResponse = await fetch(githubRepo.languages_url, {
              headers: {
                Authorization: `Bearer ${user.githubToken}`,
                Accept: 'application/vnd.github.v3+json',
              },
            });
            const languages = langResponse.ok ? await langResponse.json() as any : null;

            repository = await context.prisma.repository.update({
              where: { id: repository.id },
              data: {
                description: githubRepo.description,
                defaultBranch: githubRepo.default_branch,
                sizeKb: githubRepo.size,
                starCount: githubRepo.stargazers_count,
                forkCount: githubRepo.forks_count,
                isPrivate: githubRepo.private,
                languages: JSON.stringify(languages),
                topics: githubRepo.topics?.join(',') || "",
              },
            });
          }
        } catch (error) {
          context.logger.warn({ error }, 'Failed to fetch GitHub metadata (non-critical)');
        }
      }

      // Create analysis record
      const analysis = await context.prisma.analysis.create({
        data: {
          repositoryId: repository.id,
          userId: context.user.userId,
          scope: 'REPO',
          targetPath: parsed.path || null,
          status: 'PENDING',
          depth: depth as any,
          metadata: techniques ? JSON.stringify({ requestedTechniques: techniques }) : undefined,
        },
        include: {
          repository: true,
          results: true,
        },
      });

      // Dispatch to BullMQ job queue
      await queueService.addAnalysisJob({
        repositoryId: repository.id,
        userId: context.user.userId,
        analysisId: analysis.id,
        url: normalizedUrl,
        depth: depth as any,
        requestedPlugins: techniques || [],
      });

      context.logger.info(
        { analysisId: analysis.id, repo: normalizedUrl, depth },
        'Repository analysis created and queued'
      );

      return analysis;
    },

    analyzeSnippet: async (
      _: any,
      args: { input: { code: string; language?: string; techniques?: string[] } },
      context: GraphQLContext
    ) => {
      if (!context.user) throw new AuthenticationError();

      const { code, language, techniques } = args.input;

      if (!code || code.trim().length === 0) {
        throw new ValidationError('Code snippet cannot be empty');
      }

      if (code.length > 100 * 1024) {
        throw new ValidationError('Code snippet exceeds maximum size of 100KB');
      }

      const analysis = await context.prisma.analysis.create({
        data: {
          userId: context.user.userId,
          scope: 'SNIPPET',
          snippetContent: code,
          snippetLanguage: language,
          status: 'PENDING',
          depth: 'STANDARD',
          metadata: techniques ? JSON.stringify({ requestedTechniques: techniques }) : undefined,
        },
        include: {
          results: true,
        },
      });

      // Dispatch to BullMQ job queue
      await queueService.addAnalysisJob({
        repositoryId: 'snippet',
        userId: context.user.userId,
        analysisId: analysis.id,
        url: 'snippet',
        depth: 'STANDARD',
        requestedPlugins: techniques || [],
      });

      context.logger.info(
        { analysisId: analysis.id, language, codeLength: code.length },
        'Snippet analysis created and queued'
      );

      return analysis;
    },

    analyzeFile: async (
      _: any,
      args: {
        input: { repositoryId: string; filePath: string; depth?: string; techniques?: string[] };
      },
      context: GraphQLContext
    ) => {
      if (!context.user) throw new AuthenticationError();

      const { repositoryId, filePath, depth = 'STANDARD', techniques } = args.input;

      const repo = await context.prisma.repository.findUnique({
        where: { id: repositoryId },
      });

      if (!repo) throw new NotFoundError('Repository', repositoryId);

      const analysis = await context.prisma.analysis.create({
        data: {
          repositoryId: repo.id,
          userId: context.user.userId,
          scope: 'FILE',
          targetPath: filePath,
          status: 'PENDING',
          depth: depth as any,
          metadata: techniques ? { requestedTechniques: techniques } : undefined,
        },
        include: {
          repository: true,
          results: true,
        },
      });

      // Dispatch to BullMQ job queue
      await queueService.addAnalysisJob({
        repositoryId: repositoryId,
        userId: context.user.userId,
        analysisId: analysis.id,
        url: repo.githubUrl, // Worker will fetch specific file using targetPath
        depth: depth as any,
        requestedPlugins: techniques || [],
      });

      context.logger.info(
        { analysisId: analysis.id, repoId: repositoryId, filePath },
        'File analysis created and queued'
      );

      return analysis;
    },
  },

  Analysis: {
    repository: (parent: any, _: any, context: GraphQLContext) => {
      if (parent.repository) return parent.repository;
      if (!parent.repositoryId) return null;
      return context.prisma.repository.findUnique({
        where: { id: parent.repositoryId },
      });
    },

    results: (parent: any, _: any, context: GraphQLContext) => {
      if (parent.results) return parent.results;
      return context.prisma.explanationResult.findMany({
        where: { analysisId: parent.id },
        orderBy: { createdAt: 'asc' },
      });
    },
  },

  ExplanationResult: {
    content: (parent: any) => {
      if (typeof parent.content === 'string') {
        try {
          return JSON.parse(parent.content);
        } catch (e) {
          return parent.content;
        }
      }
      return parent.content;
    },
  },
};
