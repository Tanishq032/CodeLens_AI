import { ExplanationPlugin, AnalysisContext, ExplanationResult } from '../types';
import { llmService } from '../../services/llm.service';

const SUMMARY_PROMPT = `
You are an expert software architect. Your goal is to provide a clear, natural-language summary of the provided code.
The explanation should be easy to understand for both junior engineers and non-technical stakeholders.

CODE CONTEXT:
Scope: {scope}
{repoContext}

CODE:
\`\`\`{language}
{code}
\`\`\`

OUTPUT FORMAT:
Return a JSON object with exactly these fields:
- "purpose": A 1-2 sentence summary of what this code does.
- "keyComponents": An array of strings describing the most important parts/functions.
- "patterns": An array of strings describing any design patterns or conventions used.
- "audienceSummary": A 1-sentence non-technical summary.

Ensure the response is valid JSON.
`;

export class NaturalLanguagePlugin implements ExplanationPlugin {
  id = 'natural-language-summary';
  name = 'Natural Language Summary';
  description = 'LLM-generated plain-English explanation of purpose, logic, and patterns.';
  supportedInputTypes = ['FILE', 'SNIPPET', 'REPO', 'MODULE'] as any[];
  renderHint = 'TEXT' as any;
  priority = 'P0' as any;

  canHandle(context: AnalysisContext): boolean {
    return true; // Can handle almost anything that has code or file structure
  }

  async explain(context: AnalysisContext): Promise<ExplanationResult> {
    // Collect the code to analyze
    let code = '';
    let language = 'text';

    if (context.scope === 'SNIPPET' && context.snippet) {
      code = context.snippet.content;
      language = context.snippet.language || 'text';
    } else if (context.scope === 'FILE' && context.files.length > 0) {
      code = context.files[0].content;
      language = context.files[0].language;
    } else {
      // For REPO or MODULE, we might summarize the file tree or README
      code = JSON.stringify(context.repository?.fileTree.map(f => f.path) || [], null, 2);
      language = 'json';
    }

    // Limit code length to avoid blowing up context (e.g. max 50k chars)
    if (code.length > 50000) {
      code = code.substring(0, 50000) + '\n... [TRUNCATED DUE TO SIZE] ...';
    }

    const repoContext = context.repository ? `Repository: ${context.repository.fullName}` : 'No repository context.';

    const prompt = await llmService.formatPrompt(SUMMARY_PROMPT, {
      scope: context.scope,
      repoContext,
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
      confidence: 0.95,
    };
  }
}
