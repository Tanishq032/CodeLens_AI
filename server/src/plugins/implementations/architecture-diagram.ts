import { ExplanationPlugin, AnalysisContext, ExplanationResult } from '../types';
import { llmService } from '../../services/llm.service';
import { astParser } from '../../analyzer/parser';

const MERMAID_PROMPT = `
You are an expert software architect. Analyze the provided codebase structural data and generate a Mermaid.js Architecture Diagram showing the modules, services, and boundaries.

CODE STRUCTURE:
{structure}

REQUIREMENTS:
1. Output valid Mermaid syntax ONLY. Do not wrap in markdown \`\`\`mermaid or include any other text.
2. Use a 'graph TD' or 'graph LR' format.
3. Group related files into subgraphs (e.g. Services, UI, Database).
4. Use clear, descriptive node names.
5. CRITICAL: Node IDs MUST NOT be the exact same word as a Subgraph name (e.g., if you have 'subgraph Styles', do not create a node named 'Styles').
6. CRITICAL: Do NOT draw arrows between subgraphs directly. Only draw arrows between nodes (e.g., NodeA --> NodeB).
7. If the input is just a snippet, generate a diagram showing how the functions/classes inside the snippet relate to each other.

Example Output:
graph TD
  subgraph Frontend
    UI[React UI]
  end
  subgraph Backend
    API[Fastify Server]
    DB[(PostgreSQL)]
  end
  UI --> API
  API --> DB
`;

export class ArchitectureDiagramPlugin implements ExplanationPlugin {
  id = 'architecture-diagram';
  name = 'Architecture Diagram';
  description = 'Auto-generated system architecture showing modules, services, and boundaries.';
  supportedInputTypes = ['FILE', 'REPO', 'MODULE'] as any[];
  renderHint = 'DIAGRAM' as any;
  priority = 'P0' as any;

  canHandle(context: AnalysisContext): boolean {
    // Only makes sense if there are files or a repository tree
    return context.files.length > 0 || (context.repository?.fileTree.length || 0) > 0;
  }

  async explain(context: AnalysisContext): Promise<ExplanationResult> {
    let structureData = '';

    if (context.scope === 'REPO' && context.repository) {
      // Summarize repo structure
      const files = context.repository.fileTree.map(f => f.path);
      structureData = `Repository structure: \n${files.slice(0, 100).join('\n')}`;
      if (files.length > 100) structureData += '\\n... (truncated)';
    } else if (context.files.length > 0) {
      // Use AST parser to extract structural info from the files
      const parseResults = context.files.map(f => {
        const result = astParser.parseFile(f.content, f.path);
        return `File: ${f.path}\nExports: ${result.exports.join(',')}\nFunctions: ${result.functions.map(fn => fn.name).join(', ')}\nImports: ${result.imports.map(i => i.source).join(', ')}`;
      });
      structureData = parseResults.join('\\n\\n');
    }

    const prompt = await llmService.formatPrompt(MERMAID_PROMPT, {
      structure: structureData,
    });

    let mermaidSyntax = await llmService.generateText(prompt, {
      temperature: 0.1, // Strict determinism for diagrams
    });

    // Clean up if the LLM still wrapped it
    mermaidSyntax = mermaidSyntax.replace(/```mermaid\n?/g, '').replace(/```\n?/g, '').trim();

    return {
      techniqueId: this.id,
      techniqueName: this.name,
      content: { mermaid: mermaidSyntax },
      renderType: this.renderHint,
      confidence: 0.85,
    };
  }
}
