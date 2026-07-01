import { ChatOpenAI } from '@langchain/openai';
import { PromptTemplate } from '@langchain/core/prompts';
import { StringOutputParser } from '@langchain/core/output_parsers';
import { env } from '../config/env';
import { logger } from '../config/logger';

export interface LLMGenerateOptions {
  systemPrompt?: string;
  temperature?: number;
  maxTokens?: number;
  responseFormat?: 'text' | 'json_object';
}

class LLMService {
  private model: ChatOpenAI;

  constructor() {
    // We use the OpenAI compatible client because OpenRouter, Groq, Together, etc. 
    // all provide an OpenAI-compatible API endpoint.
    this.model = new ChatOpenAI({
      apiKey: env.LLM_API_KEY,
      configuration: {
        baseURL: env.LLM_BASE_URL,
      },
      modelName: env.LLM_MODEL,
      maxTokens: env.LLM_MAX_TOKENS,
      temperature: 0.2, // Default to low temperature for code reasoning
    });
    
    logger.info(`LLM Service initialized with model: ${env.LLM_MODEL} at ${env.LLM_BASE_URL}`);
  }

  /**
   * Core generation method using a prompt string
   */
  public async generateText(prompt: string, options?: LLMGenerateOptions): Promise<string> {
    try {
      let model = this.model;
      
      // Override model settings if provided
      if (options?.temperature !== undefined || options?.maxTokens !== undefined) {
        model = new ChatOpenAI({
          apiKey: env.LLM_API_KEY,
          configuration: { baseURL: env.LLM_BASE_URL },
          modelName: env.LLM_MODEL,
          maxTokens: options.maxTokens ?? env.LLM_MAX_TOKENS,
          temperature: options.temperature ?? 0.2,
        });
      }

      // If json is requested, append a strong instruction to the system prompt
      let finalSystemPrompt = options?.systemPrompt || '';
      if (options?.responseFormat === 'json_object') {
        finalSystemPrompt += '\nIMPORTANT: You must return ONLY valid JSON. Do not wrap it in markdown block quotes.';
      }

      const messages: any[] = [];
      if (finalSystemPrompt) {
        messages.push(['system', finalSystemPrompt]);
      }
      messages.push(['human', prompt]);

      const parser = new StringOutputParser();
      const response = await model.invoke(messages);
      
      return await parser.invoke(response);
    } catch (error) {
      logger.error({ err: error }, 'LLM Generation failed');
      throw new Error('Failed to generate explanation from LLM provider.');
    }
  }

  /**
   * Helper to format prompts securely
   */
  public async formatPrompt(template: string, variables: Record<string, any>): Promise<string> {
    let result = template;
    for (const [key, value] of Object.entries(variables)) {
      result = result.replaceAll(`{${key}}`, String(value));
    }
    return result;
  }

  /**
   * Safe JSON parsing from LLM output (removes markdown code blocks if present)
   */
  public parseJsonResult<T>(text: string): T {
    try {
      // Remove ```json and ``` if the model wrapped it
      const cleaned = text.replace(/```json\n?/g, '').replace(/```\n?/g, '').trim();
      return JSON.parse(cleaned) as T;
    } catch (error) {
      logger.error({ err: error, text }, 'Failed to parse JSON from LLM response');
      throw new Error('LLM returned invalid JSON structure.');
    }
  }
}

export const llmService = new LLMService();
