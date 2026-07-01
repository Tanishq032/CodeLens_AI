import { GraphQLContext } from '../context.js';
import { AuthenticationError, NotFoundError } from '../../utils/errors.js';
import { parseGitHubUrl } from '../../utils/github-api.js';
import { env } from '../../config/env.js';


export const repositoryResolvers = {
  Query: {
    repository: async (_: any, args: { id: string }, context: GraphQLContext) => {
      const repo = await context.prisma.repository.findUnique({
        where: { id: args.id },
      });

      if (!repo) throw new NotFoundError('Repository', args.id);
      return repo;
    },

    repositoryByUrl: async (_: any, args: { githubUrl: string }, context: GraphQLContext) => {
      const normalized = args.githubUrl.replace(/\.git$/, '').replace(/\/$/, '');
      return context.prisma.repository.findUnique({
        where: { githubUrl: normalized },
      });
    },

    myRepositories: async (
      _: any,
      args: { limit?: number; offset?: number },
      context: GraphQLContext
    ) => {
      if (!context.user) throw new AuthenticationError();

      return context.prisma.repository.findMany({
        where: { userId: context.user.userId },
        orderBy: { lastAnalyzedAt: 'desc' },
        take: args.limit || 20,
        skip: args.offset || 0,
      });
    },
    
    fileContent: async (
      _: any,
      args: { repositoryId: string; path: string },
      context: GraphQLContext
    ) => {
      if (!context.user) throw new AuthenticationError();

      const repo = await context.prisma.repository.findUnique({
        where: { id: args.repositoryId },
      });

      if (!repo) throw new NotFoundError('Repository', args.repositoryId);

      const user = await context.prisma.user.findUnique({
        where: { id: context.user.userId },
      });

      if (repo.isPrivate && !user?.githubToken && !env.GITHUB_TOKEN) {
        throw new AuthenticationError('GitHub token required to fetch private repository file content');
      }

      const token = user?.githubToken || env.GITHUB_TOKEN || undefined;

      const parsed = parseGitHubUrl(repo.githubUrl);
      if (!parsed) throw new Error('Invalid repository URL');

      try {
        const headers: Record<string, string> = {
          Accept: 'application/vnd.github.v3.raw',
        };
        if (token) {
          headers.Authorization = `Bearer ${token}`;
        }

        const response = await fetch(
          `https://api.github.com/repos/${parsed.owner}/${parsed.repo}/contents/${args.path}`,
          { headers }
        );

        if (!response.ok) {
          if (response.status === 404) throw new NotFoundError('File', args.path);
          throw new Error(`GitHub API error: ${response.status}`);
        }

        return response.text();
      } catch (error: any) {
        context.logger.error({ error, repoId: args.repositoryId, path: args.path }, 'Failed to fetch file content');
        throw new Error(`Failed to fetch file content: ${error.message}`);
      }
    },
  },

  Mutation: {
    deleteRepository: async (_: any, args: { id: string }, context: GraphQLContext) => {
      if (!context.user) throw new AuthenticationError();

      const repo = await context.prisma.repository.findUnique({
        where: { id: args.id },
      });

      if (!repo) throw new NotFoundError('Repository', args.id);
      if (repo.userId !== context.user.userId) {
        throw new AuthenticationError('Not authorized to delete this repository');
      }

      await context.prisma.repository.delete({ where: { id: args.id } });
      return true;
    },

    refreshRepository: async (_: any, args: { id: string }, context: GraphQLContext) => {
      if (!context.user) throw new AuthenticationError();

      const repo = await context.prisma.repository.findUnique({
        where: { id: args.id },
      });

      if (!repo) throw new NotFoundError('Repository', args.id);

      // Fetch fresh metadata from GitHub
      const user = await context.prisma.user.findUnique({
        where: { id: context.user.userId },
      });

      if (!user?.githubToken) {
        throw new AuthenticationError('GitHub token required to refresh repository');
      }

      const parsed = parseGitHubUrl(repo.githubUrl);
      if (!parsed) throw new Error('Invalid repository URL');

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

        if (!response.ok) throw new Error(`GitHub API error: ${response.status}`);

        const githubRepo = await response.json() as any;

        // Fetch languages
        const langResponse = await fetch(githubRepo.languages_url, {
          headers: {
            Authorization: `Bearer ${user.githubToken}`,
            Accept: 'application/vnd.github.v3+json',
          },
        });
        const languages = await langResponse.json() as any;

        return context.prisma.repository.update({
          where: { id: args.id },
          data: {
            description: githubRepo.description,
            defaultBranch: githubRepo.default_branch,
            sizeKb: githubRepo.size,
            starCount: githubRepo.stargazers_count,
            forkCount: githubRepo.forks_count,
            isPrivate: githubRepo.private,
            languages,
            topics: githubRepo.topics || [],
          },
        });
      } catch (error: any) {
        context.logger.error({ error, repoId: args.id }, 'Failed to refresh repository');
        throw new Error(`Failed to refresh repository: ${error.message}`);
      }
    },
  },

  Repository: {
    analyses: (parent: any, _: any, context: GraphQLContext) => {
      return context.prisma.analysis.findMany({
        where: { repositoryId: parent.id },
        orderBy: { createdAt: 'desc' },
        take: 20,
      });
    },
    
    languages: (parent: any) => {
      if (typeof parent.languages === 'string') {
        try {
          return JSON.parse(parent.languages);
        } catch (e) {
          return {};
        }
      }
      return parent.languages || {};
    },

    fileTree: (parent: any) => {
      if (typeof parent.fileTree === 'string') {
        try {
          return JSON.parse(parent.fileTree);
        } catch (e) {
          return [];
        }
      }
      return parent.fileTree || [];
    },
  },
};
