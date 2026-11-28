import OpenAI from 'openai';
import { toResponseInputItems } from 'openai/lib/responses/ResponseInputItems';
import type { LlmProvider, LlmRunInput, LlmRunResult } from './llm-provider.js';

interface OpenAiProviderOptions {
  apiKey: string;
  model: string;
  timeoutMs: number;
}

/**
 * OpenAI con function calling sobre la Responses API (la recomendada para herramientas).
 * `store: false`: OpenAI no guarda las conversaciones; el razonamiento viaja cifrado entre
 * vueltas (`reasoning.encrypted_content`), como pide la documentación para modelos de razonamiento.
 */
export class OpenAiProvider implements LlmProvider {
  readonly model: string;
  private readonly client: OpenAI;

  constructor({ apiKey, model, timeoutMs }: OpenAiProviderOptions) {
    this.model = model;
    this.client = new OpenAI({ apiKey, timeout: timeoutMs, maxRetries: 1 });
  }

  async run({
    system,
    messages,
    tools,
    executeTool,
    maxOutputTokens,
    maxToolRounds,
  }: LlmRunInput): Promise<LlmRunResult> {
    const input: OpenAI.Responses.ResponseInput = messages.map((message) => ({
      role: message.role,
      content: message.content,
    }));
    const usage = { inputTokens: 0, outputTokens: 0 };

    for (let round = 0; ; round++) {
      const lastRound = round >= maxToolRounds;
      const response = await this.client.responses.create({
        model: this.model,
        instructions: system,
        input,
        tools: tools.map((tool) => ({ type: 'function', strict: true, ...tool })),
        // En la última vuelta se obliga a responder con texto.
        tool_choice: lastRound ? 'none' : 'auto',
        max_output_tokens: maxOutputTokens,
        reasoning: { effort: 'low' },
        store: false,
        include: ['reasoning.encrypted_content'],
      });
      usage.inputTokens += response.usage?.input_tokens ?? 0;
      usage.outputTokens += response.usage?.output_tokens ?? 0;

      const calls = response.output.filter((item) => item.type === 'function_call');
      if (calls.length === 0 || lastRound) return { text: response.output_text, usage };

      input.push(...toResponseInputItems(response.output));
      for (const call of calls) {
        const output = await executeTool({ name: call.name, arguments: call.arguments });
        input.push({ type: 'function_call_output', call_id: call.call_id, output });
      }
    }
  }
}
