import { Octokit } from '@octokit/rest';
import { env } from '../config/env';
import { logger } from '../config/logger';

export interface RepositoryFile {
  path: string;
  content: string;
  size: number;
}

export interface RepositoryTreeItem {
  path: string;
  type: 'blob' | 'tree';
  size?: number;
  url: string;
}

class GitHubService {
  private octokit: Octokit;

  constructor() {
    this.octokit = new Octokit({
      auth: env.GITHUB_TOKEN || undefined,
      log: {
        debug: () => {},
        info: () => {},
        warn: logger.warn.bind(logger),
        error: logger.error.bind(logger),
      },
      request: {
        // Add minimal retry logic
        retries: 3,
        retryAfter: 5,
      },
    });
  }


  /**
   * Parse a github URL into owner and repo name.
   */
  public parseUrl(url: string): { owner: string; repo: string } | null {
    try {
      const match = url.match(/github\.com\/([^\/]+)\/([^\/]+)/);
      if (!match) return null;
      
      // Remove .git suffix if present
      const repo = match[2].replace(/\.git$/, '');
      return { owner: match[1], repo };
    } catch {
      return null;
    }
  }

  /**
   * Fetch the repository metadata
   */
  public async getRepoMetadata(owner: string, repo: string) {
    try {
      const { data } = await this.octokit.repos.get({ owner, repo });
      return data;
    } catch (error: any) {
      logger.error({ err: error, owner, repo }, 'Failed to fetch repo metadata');
      throw new Error(`Cannot access repository ${owner}/${repo}. Check if it is public or if your token has access.`);
    }
  }

  /**
   * Fetch the complete repository tree recursively
   */
  public async getRepoTree(owner: string, repo: string, defaultBranch: string = 'main'): Promise<RepositoryTreeItem[]> {
    try {
      const { data } = await this.octokit.git.getTree({
        owner,
        repo,
        tree_sha: defaultBranch,
        recursive: 'true',
      });

      if (data.truncated) {
        logger.warn({ owner, repo }, 'Repository tree was truncated due to size limits');
      }

      return data.tree
        .filter((item) => item.path && item.type)
        .map((item) => ({
          path: item.path as string,
          type: item.type as 'blob' | 'tree',
          size: item.size,
          url: item.url as string,
        }));
    } catch (error) {
      logger.error({ err: error, owner, repo }, 'Failed to fetch repo tree');
      throw new Error('Failed to fetch repository tree structure.');
    }
  }

  /**
   * Fetch the content of a specific file
   */
  public async getFileContent(owner: string, repo: string, path: string): Promise<string> {
    try {
      const { data } = await this.octokit.repos.getContent({
        owner,
        repo,
        path,
      });

      // If it's a file, it will have content and encoding
      if ('content' in data && data.encoding === 'base64') {
        return Buffer.from(data.content, 'base64').toString('utf8');
      }

      throw new Error('Requested path is not a file');
    } catch (error) {
      logger.error({ err: error, owner, repo, path }, 'Failed to fetch file content');
      throw new Error(`Failed to fetch file content for ${path}.`);
    }
  }
}

export const githubService = new GitHubService();
