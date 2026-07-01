/**
 * GitHub URL parsing and validation utilities
 */

export interface ParsedGitHubUrl {
  owner: string;
  repo: string;
  type: 'repo' | 'file' | 'directory' | 'branch' | 'pr' | 'commit';
  branch?: string;
  path?: string;
  prNumber?: number;
  commitSha?: string;
}

const GITHUB_URL_REGEX =
  /^https?:\/\/github\.com\/([^\/]+)\/([^\/]+)(?:\/(?:tree|blob)\/([^\/]+)(?:\/(.+))?)?(?:\/pull\/(\d+))?(?:\/commit\/([a-f0-9]+))?$/;

/**
 * Parse a GitHub URL into its component parts
 */
export function parseGitHubUrl(url: string): ParsedGitHubUrl | null {
  // Normalize: remove trailing slashes and .git suffix
  const normalized = url.replace(/\.git$/, '').replace(/\/$/, '');

  const match = normalized.match(GITHUB_URL_REGEX);
  if (!match) return null;

  const [, owner, repo, branch, path, prNumber, commitSha] = match;

  // Determine type
  let type: ParsedGitHubUrl['type'] = 'repo';
  if (prNumber) type = 'pr';
  else if (commitSha) type = 'commit';
  else if (path && normalized.includes('/blob/')) type = 'file';
  else if (path && normalized.includes('/tree/')) type = 'directory';
  else if (branch) type = 'branch';

  return {
    owner,
    repo,
    type,
    branch: branch || undefined,
    path: path || undefined,
    prNumber: prNumber ? parseInt(prNumber, 10) : undefined,
    commitSha: commitSha || undefined,
  };
}

/**
 * Validate if a string is a valid GitHub URL
 */
export function isValidGitHubUrl(url: string): boolean {
  return parseGitHubUrl(url) !== null;
}

/**
 * Build a GitHub API URL from parsed components
 */
export function buildGitHubApiUrl(parsed: ParsedGitHubUrl): string {
  const base = `https://api.github.com/repos/${parsed.owner}/${parsed.repo}`;

  if (parsed.type === 'pr' && parsed.prNumber) {
    return `${base}/pulls/${parsed.prNumber}`;
  }
  if (parsed.type === 'commit' && parsed.commitSha) {
    return `${base}/commits/${parsed.commitSha}`;
  }
  if ((parsed.type === 'file' || parsed.type === 'directory') && parsed.path) {
    const ref = parsed.branch ? `?ref=${parsed.branch}` : '';
    return `${base}/contents/${parsed.path}${ref}`;
  }

  return base;
}

/**
 * Detect primary language from GitHub languages object
 */
export function getPrimaryLanguage(languages: Record<string, number>): string | null {
  const entries = Object.entries(languages);
  if (entries.length === 0) return null;

  entries.sort(([, a], [, b]) => b - a);
  return entries[0][0];
}

/**
 * Map file extension to language name
 */
export function getLanguageFromExtension(ext: string): string {
  const map: Record<string, string> = {
    '.ts': 'TypeScript',
    '.tsx': 'TypeScript',
    '.js': 'JavaScript',
    '.jsx': 'JavaScript',
    '.py': 'Python',
    '.go': 'Go',
    '.rs': 'Rust',
    '.java': 'Java',
    '.kt': 'Kotlin',
    '.swift': 'Swift',
    '.rb': 'Ruby',
    '.php': 'PHP',
    '.cs': 'C#',
    '.cpp': 'C++',
    '.c': 'C',
    '.h': 'C',
    '.hpp': 'C++',
    '.scala': 'Scala',
    '.vue': 'Vue',
    '.svelte': 'Svelte',
    '.dart': 'Dart',
    '.r': 'R',
    '.lua': 'Lua',
    '.sh': 'Shell',
    '.bash': 'Shell',
    '.yml': 'YAML',
    '.yaml': 'YAML',
    '.json': 'JSON',
    '.xml': 'XML',
    '.html': 'HTML',
    '.css': 'CSS',
    '.scss': 'SCSS',
    '.sql': 'SQL',
    '.md': 'Markdown',
    '.dockerfile': 'Dockerfile',
    '.tf': 'Terraform',
    '.proto': 'Protocol Buffers',
  };

  return map[ext.toLowerCase()] || 'Unknown';
}
