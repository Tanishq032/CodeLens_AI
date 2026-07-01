import { pluginRegistry } from './registry';
import { NaturalLanguagePlugin } from './implementations/natural-language';
import { ArchitectureDiagramPlugin } from './implementations/architecture-diagram';
import { CallGraphPlugin } from './implementations/call-graph';
import { DataFlowPlugin } from './implementations/data-flow';
import { DependencyMapPlugin } from './implementations/dependency-map';
import { AnnotatedCodePlugin } from './implementations/annotated-code';

export function initializePlugins() {
  pluginRegistry.register(new NaturalLanguagePlugin());
  pluginRegistry.register(new ArchitectureDiagramPlugin());
  pluginRegistry.register(new CallGraphPlugin());
  pluginRegistry.register(new DataFlowPlugin());
  pluginRegistry.register(new DependencyMapPlugin());
  pluginRegistry.register(new AnnotatedCodePlugin());
}
