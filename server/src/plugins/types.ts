// ─── Explanation Plugin Framework — Type Definitions ───────────
// This defines the plugin interface contract as specified in the PRD.
// All explanation techniques must implement the ExplanationPlugin interface.
// ────────────────────────────────────────────────────────────────

/**
 * Types of input that a plugin can accept
 */
export type InputType = 'FILE' | 'SNIPPET' | 'REPO' | 'MODULE' | 'PR';

/**
 * Types of rendering output
 */
export type RenderType = 'DIAGRAM' | 'TEXT' | 'INTERACTIVE' | 'MIXED';

/**
 * Analysis depth levels
 */
export type AnalysisDepthType = 'OVERVIEW' | 'STANDARD' | 'DEEP';

/**
 * Represents a node in the file tree
 */
export interface FileNode {
  name: string;
  path: string;
  type: 'file' | 'directory';
  size?: number;
  language?: string;
  children?: FileNode[];
  content?: string;
}

/**
 * The normalized data structure passed to each plugin.
 * Contains all parsed code information needed for analysis.
 */
export interface AnalysisContext {
  // Scope information
  scope: InputType;
  depth: AnalysisDepthType;

  // Repository metadata (null for snippet scope)
  repository?: {
    name: string;
    owner: string;
    fullName: string;
    description?: string;
    languages: Record<string, number>;
    defaultBranch: string;
    fileTree: FileNode[];
  };

  // Target files for analysis
  files: Array<{
    path: string;
    content: string;
    language: string;
    size: number;
  }>;

  // Snippet (for SNIPPET scope)
  snippet?: {
    content: string;
    language?: string;
  };

  // Dependency information
  dependencies?: {
    production: Record<string, string>;
    development: Record<string, string>;
    packageManager: string;
  };

  // Additional context
  metadata?: Record<string, any>;
}

/**
 * The result returned by an explanation plugin
 */
export interface ExplanationResult {
  /** Plugin identifier */
  techniqueId: string;

  /** Display name */
  techniqueName: string;

  /** The explanation content (structure varies per plugin) */
  content: any;

  /** How this result should be rendered */
  renderType: RenderType;

  /** Confidence score (0.0 - 1.0) */
  confidence?: number;

  /** Processing time in milliseconds */
  processingTimeMs?: number;

  /** LLM tokens consumed */
  tokenCount?: number;
}

/**
 * The core ExplanationPlugin interface.
 * Every explanation technique must implement this contract.
 */
export interface ExplanationPlugin {
  /** Unique plugin identifier */
  id: string;

  /** Display name */
  name: string;

  /** Description of what this plugin does */
  description: string;

  /** Input types this plugin supports */
  supportedInputTypes: InputType[];

  /** How this plugin's results should be rendered */
  renderHint: RenderType;

  /** Priority level */
  priority: 'P0' | 'P1' | 'P2';

  /**
   * Execute the explanation analysis.
   * This is the core method that performs the actual work.
   */
  explain(context: AnalysisContext): Promise<ExplanationResult>;

  /**
   * Check if this plugin can handle the given context.
   * Used by the registry to filter applicable plugins.
   */
  canHandle(context: AnalysisContext): boolean;
}
