import { ExplanationPlugin, AnalysisContext, ExplanationResult } from '../types';
import { llmService } from '../../services/llm.service';

const DATA_FLOW_PROMPT = `
You are an expert system architect. Analyze the provided code and trace how data moves through it.
Create a layered flow diagram that represents data creation, transformation, and consumption.

CODE:
\`\`\`{language}
{code}
\`\`\`

OUTPUT FORMAT:
Return a valid JSON object matching this structure:
{
  "steps": [
    {
      "id": "step_1",
      "label": "User Input",
      "type": "input",
      "description": "User provides email and password"
    },
    ...
  ],
  "transitions": [
    {
      "from": "step_1",
      "to": "step_2",
      "label": "POST /login"
    },
    ...
  ]
}

Only return the JSON.
`;

export class DataFlowPlugin implements ExplanationPlugin {
  id = 'data-flow';
  name = 'Data Flow Diagram';
  description = 'Traces how data is created, transformed, and consumed across the codebase.';
  supportedInputTypes = ['FILE', 'SNIPPET', 'MODULE'] as any[];
  renderHint = 'INTERACTIVE' as any;
  priority = 'P0' as any;

  canHandle(context: AnalysisContext): boolean {
    return context.files.length > 0 || !!context.snippet;
  }

  async explain(context: AnalysisContext): Promise<ExplanationResult> {
    let codeOrStructure = '';
    let language = 'text';

    if (context.scope === 'SNIPPET' && context.snippet) {
      codeOrStructure = context.snippet.content;
      language = context.snippet.language || 'text';
    } else if (context.scope === 'REPO' && context.files.length > 0) {
      // Aggregate AST summaries for the core files to give the LLM a broader view
      const parseResults = context.files.slice(0, 15).map(f => {
        return `File: ${f.path}\nContent snippet: ${f.content.substring(0, 500)}...`;
      });
      codeOrStructure = parseResults.join('\n\n');
      language = 'multiple';
    } else if (context.files.length > 0) {
      codeOrStructure = context.files[0].content;
      language = context.files[0].language;
    }

    if (codeOrStructure.length > 25000) {
      codeOrStructure = codeOrStructure.substring(0, 25000) + '\n... [TRUNCATED]';
    }

    const prompt = await llmService.formatPrompt(DATA_FLOW_PROMPT, {
      language,
      code: codeOrStructure,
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
