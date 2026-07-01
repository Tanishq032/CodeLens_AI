import { ExplanationPlugin, AnalysisContext, ExplanationResult } from '../types';
import { llmService } from '../../services/llm.service';

const ANNOTATION_PROMPT = `
You are an expert code reviewer. Read the following code and provide inline annotations explaining the logic.
Identify the logical blocks (e.g., function definitions, loops, complex conditionals, important variable declarations) and provide a short, insightful explanation for each block.

CODE:
\`\`\`{language}
{code}
\`\`\`

OUTPUT FORMAT:
Return a JSON object containing an array of annotations matching this structure:
{
  "annotations": [
    {
      "startLine": 10,
      "endLine": 15,
      "text": "This function initializes the database connection with retry logic."
    },
    ...
  ]
}

Only return valid JSON. Do not include markdown codeblocks around the JSON.
`;

export class AnnotatedCodePlugin implements ExplanationPlugin {
  id = 'annotated-code';
  name = 'Annotated Code View';
  description = 'Inline AI-generated annotations explaining each logical block.';
  supportedInputTypes = ['FILE', 'SNIPPET'] as any[];
  renderHint = 'MIXED' as any;
  priority = 'P0' as any;

  canHandle(context: AnalysisContext): boolean {
    return context.files.length > 0 || !!context.snippet;
  }

  async explain(context: AnalysisContext): Promise<ExplanationResult> {
    let code = '';
    let language = 'text';

    if (context.scope === 'SNIPPET' && context.snippet) {
      code = context.snippet.content;
      language = context.snippet.language || 'text';
    } else if (context.files.length > 0) {
      code = context.files[0].content;
      language = context.files[0].language;
    }

    // Limit to smaller files for annotation
    if (code.length > 15000) {
      code = code.substring(0, 15000) + '\n// ... [TRUNCATED]';
    }

    const prompt = await llmService.formatPrompt(ANNOTATION_PROMPT, {
      language,
      code,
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
