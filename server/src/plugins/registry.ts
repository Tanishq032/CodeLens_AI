// ─── Explanation Plugin Registry ───────────────────────────────
// Runtime registry where explanation plugins are registered,
// discovered, and invoked.
// ────────────────────────────────────────────────────────────────

import { ExplanationPlugin, AnalysisContext, ExplanationResult } from './types.js';
import { logger } from '../config/logger.js';

class PluginRegistry {
  private plugins: Map<string, ExplanationPlugin> = new Map();

  /**
   * Register a new explanation plugin
   */
  register(plugin: ExplanationPlugin): void {
    if (this.plugins.has(plugin.id)) {
      logger.warn({ pluginId: plugin.id }, 'Plugin already registered, overwriting');
    }

    this.plugins.set(plugin.id, plugin);
    logger.info(
      { pluginId: plugin.id, name: plugin.name, priority: plugin.priority },
      'Plugin registered'
    );
  }

  /**
   * Unregister a plugin by ID
   */
  unregister(pluginId: string): boolean {
    const removed = this.plugins.delete(pluginId);
    if (removed) {
      logger.info({ pluginId }, 'Plugin unregistered');
    }
    return removed;
  }

  /**
   * Get a specific plugin by ID
   */
  get(pluginId: string): ExplanationPlugin | undefined {
    return this.plugins.get(pluginId);
  }

  /**
   * Get all registered plugins
   */
  getAll(): ExplanationPlugin[] {
    return Array.from(this.plugins.values());
  }

  /**
   * Get plugins that can handle a given analysis context
   */
  getApplicable(context: AnalysisContext): ExplanationPlugin[] {
    return this.getAll().filter((plugin) => {
      // Check if plugin supports this input type
      const supportsInput = plugin.supportedInputTypes.includes(context.scope);
      // Check plugin-specific canHandle logic
      const canHandle = plugin.canHandle(context);
      return supportsInput && canHandle;
    });
  }

  /**
   * Get plugins filtered by specific technique IDs
   */
  getByIds(techniqueIds: string[]): ExplanationPlugin[] {
    return techniqueIds
      .map((id) => this.plugins.get(id))
      .filter((p): p is ExplanationPlugin => p !== undefined);
  }

  /**
   * Execute all applicable plugins for a given context
   */
  async executeAll(
    context: AnalysisContext,
    techniqueIds?: string[]
  ): Promise<ExplanationResult[]> {
    const plugins = techniqueIds
      ? this.getByIds(techniqueIds).filter((p) => p.canHandle(context))
      : this.getApplicable(context);

    if (plugins.length === 0) {
      logger.warn({ scope: context.scope }, 'No applicable plugins found for context');
      return [];
    }

    logger.info(
      {
        scope: context.scope,
        pluginCount: plugins.length,
        plugins: plugins.map((p) => p.id),
      },
      'Executing explanation plugins'
    );

    const results: ExplanationResult[] = [];

    // Execute plugins in parallel with individual error handling
    const promises = plugins.map(async (plugin) => {
      const start = Date.now();
      try {
        const result = await plugin.explain(context);
        result.processingTimeMs = Date.now() - start;

        logger.info(
          {
            pluginId: plugin.id,
            processingTimeMs: result.processingTimeMs,
            confidence: result.confidence,
          },
          'Plugin execution completed'
        );

        return result;
      } catch (error: any) {
        logger.error(
          { pluginId: plugin.id, error: error.message, processingTimeMs: Date.now() - start },
          'Plugin execution failed'
        );

        // Return an error result rather than failing the entire batch
        return {
          techniqueId: plugin.id,
          techniqueName: plugin.name,
          content: { error: error.message, stack: error.stack },
          renderType: plugin.renderHint,
          confidence: 0,
          processingTimeMs: Date.now() - start,
        } as ExplanationResult;
      }
    });

    const settled = await Promise.allSettled(promises);

    for (const result of settled) {
      if (result.status === 'fulfilled') {
        results.push(result.value);
      }
    }

    return results;
  }

  /**
   * Execute a single plugin by ID
   */
  async executeOne(
    pluginId: string,
    context: AnalysisContext
  ): Promise<ExplanationResult | null> {
    const plugin = this.plugins.get(pluginId);
    if (!plugin) {
      logger.warn({ pluginId }, 'Plugin not found');
      return null;
    }

    if (!plugin.canHandle(context)) {
      logger.warn(
        { pluginId, scope: context.scope },
        'Plugin cannot handle this context'
      );
      return null;
    }

    const start = Date.now();
    const result = await plugin.explain(context);
    result.processingTimeMs = Date.now() - start;

    return result;
  }

  /**
   * Get count of registered plugins
   */
  get size(): number {
    return this.plugins.size;
  }
}

// Singleton registry
export const pluginRegistry = new PluginRegistry();
