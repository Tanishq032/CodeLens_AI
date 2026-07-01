import { ExplanationPlugin, AnalysisContext, ExplanationResult } from '../types';

export class DependencyMapPlugin implements ExplanationPlugin {
  id = 'dependency-map';
  name = 'Dependency Map';
  description = 'Visual map of all internal and external dependencies.';
  supportedInputTypes = ['REPO', 'MODULE'] as any[];
  renderHint = 'DIAGRAM' as any;
  priority = 'P0' as any;

  canHandle(context: AnalysisContext): boolean {
    // Requires repository tree to find package.json, requirements.txt, etc.
    return !!context.repository && context.repository.fileTree.length > 0;
  }

  async explain(context: AnalysisContext): Promise<ExplanationResult> {
    const files = context.repository!.fileTree;
    const packageJson = files.find(f => f.path.endsWith('package.json'));
    
    let mermaid = 'graph TD\n  Root[Project]\n';

    if (packageJson && packageJson.content) {
      try {
        const pkg = JSON.parse(packageJson.content);
        const deps = { ...pkg.dependencies, ...pkg.devDependencies };
        let count = 0;
        for (const [name, version] of Object.entries(deps)) {
          if (count++ > 20) break; // Limit for visual clarity
          // Clean package names for mermaid
          const cleanName = name.replace(/[^a-zA-Z0-9]/g, '_');
          mermaid += `  Root --> ${cleanName}[${name} @ ${version}]\n`;
        }
      } catch (e) {
        // Ignore parse errors
      }
    } else {
      mermaid += `  Root --> NoDeps[No recognizable dependency file found]\n`;
    }

    return {
      techniqueId: this.id,
      techniqueName: this.name,
      content: { mermaid },
      renderType: this.renderHint,
      confidence: 0.9,
    };
  }
}
