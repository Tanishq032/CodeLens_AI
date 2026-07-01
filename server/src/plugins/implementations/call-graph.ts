import { ExplanationPlugin, AnalysisContext, ExplanationResult } from '../types';
import { astParser } from '../../analyzer/parser';
import { llmService } from '../../services/llm.service';

const CALL_GRAPH_PROMPT = `
You are an expert system analyst. Analyze the provided codebase structural data and generate a detailed Call Graph showing how different functions and modules interact with each other.

CODE STRUCTURE:
{structure}

OUTPUT FORMAT:
Return a valid JSON object matching this structure:
{
  "nodes": [
    {
      "id": "node_1",
      "label": "app.get('/login')",
      "group": 1,
      "details": "Route handler"
    },
    ...
  ],
  "edges": [
    {
      "source": "node_1",
      "target": "node_2",
      "value": 1
    },
    ...
  ]
}

Only return the JSON.
`;

export class CallGraphPlugin implements ExplanationPlugin {
  id = 'call-graph';
  name = 'Call Graph Visualization';
  description = 'Interactive directed graph of function/method call relationships.';
  supportedInputTypes = ['FILE', 'REPO'] as any[];
  renderHint = 'INTERACTIVE' as any;
  priority = 'P0' as any;

  canHandle(context: AnalysisContext): boolean {
    return context.files.length > 0;
  }

  async explain(context: AnalysisContext): Promise<ExplanationResult> {
    let structureData = '';

    if (context.scope === 'REPO' && context.files.length > 0) {
      // Use AST parser to extract structural info from the core files
      const parseResults = context.files.slice(0, 15).map(f => {
        const result = astParser.parseFile(f.content, f.path);
        return `File: ${f.path}\nExports: ${result.exports.join(',')}\nFunctions: ${result.functions.map(fn => fn.name).join(', ')}\nImports: ${result.imports.map(i => i.source).join(', ')}`;
      });
      structureData = parseResults.join('\\n\\n');
    } else if (context.files.length > 0) {
      const result = astParser.parseFile(context.files[0].content, context.files[0].path);
      structureData = `File: ${context.files[0].path}\nFunctions: ${result.functions.map(fn => fn.name).join(', ')}`;
    }

    if (structureData.length > 25000) {
      structureData = structureData.substring(0, 25000) + '\\n... [TRUNCATED]';
    }

    const prompt = await llmService.formatPrompt(CALL_GRAPH_PROMPT, {
      structure: structureData,
    });

    const responseText = await llmService.generateText(prompt, {
      responseFormat: 'json_object',
    });

    const content = llmService.parseJsonResult(responseText);

    return {
      techniqueId: this.id,
      techniqueName: this.name,
      content,
      renderType: this.renderHint,
      confidence: 0.9,
    };
  }
}
