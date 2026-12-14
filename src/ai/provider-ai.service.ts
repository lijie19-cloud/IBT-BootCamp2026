import { Injectable, Logger, ServiceUnavailableException } from '@nestjs/common';
import type { AiClassificationInput, AiClassificationOutput, AiService } from './ai.types.js';

const MAX_TOKENS = 128;
const PROVIDER_TIMEOUT_MS = 4_000;

@Injectable()
export class ProviderAiService implements AiService {
  private readonly logger = new Logger(ProviderAiService.name);
  private readonly token = process.env.AI_PROVIDER_TOKEN;

  async classify(input: AiClassificationInput): Promise<AiClassificationOutput> {
    if (!this.token) throw new ServiceUnavailableException('AI provider token is not configured');

    const startedAt = performance.now();
    let inputTokens = 0;
    let outputTokens = 0;
    try {
      const response = await fetch(
        process.env.AI_PROVIDER_URL ?? 'https://api.openai.com/v1/chat/completions',
        {
          method: 'POST',
          headers: {
            authorization: `Bearer ${this.token}`,
            'content-type': 'application/json',
          },
          signal: AbortSignal.timeout(PROVIDER_TIMEOUT_MS),
          body: JSON.stringify({
            model: process.env.AI_MODEL ?? 'gpt-4o-mini',
            max_tokens: MAX_TOKENS,
            temperature: 0,
            response_format: { type: 'json_object' },
            messages: [
              { role: 'system', content: input.systemPrompt },
              { role: 'user', content: input.message },
            ],
          }),
        },
      );
      if (!response.ok) throw new Error(`AI provider returned HTTP ${response.status}`);
      const payload: unknown = await response.json();
      const result = this.readResponse(payload);
      inputTokens = result.inputTokens;
      outputTokens = result.outputTokens;
      return result;
    } finally {
      this.logger.log({
        latency_ms: Math.round(performance.now() - startedAt),
        input_tokens: inputTokens,
        output_tokens: outputTokens,
      }, 'Support triage AI call');
    }
  }

  private readResponse(payload: unknown): AiClassificationOutput {
    if (!payload || typeof payload !== 'object') throw new Error('Invalid AI provider response');
    const record = payload as Record<string, unknown>;
    const choices = record.choices;
    const first = Array.isArray(choices) ? choices[0] : undefined;
    const message = first && typeof first === 'object'
      ? (first as Record<string, unknown>).message
      : undefined;
    const content = message && typeof message === 'object'
      ? (message as Record<string, unknown>).content
      : undefined;
    const usage = record.usage && typeof record.usage === 'object'
      ? (record.usage as Record<string, unknown>)
      : {};
    if (typeof content !== 'string') throw new Error('AI provider returned no text content');
    return {
      content,
      inputTokens: typeof usage.prompt_tokens === 'number' ? usage.prompt_tokens : 0,
      outputTokens: typeof usage.completion_tokens === 'number' ? usage.completion_tokens : 0,
    };
  }
}
