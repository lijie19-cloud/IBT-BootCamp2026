import { Inject, Injectable, Logger } from '@nestjs/common';
import { randomUUID } from 'node:crypto';
import { validate } from 'class-validator';
import { plainToInstance } from 'class-transformer';
import { AI_SERVICE, type AiService, type TriageCategory } from '../ai/ai.types.js';
import { TriagePromptService } from '../ai/triage-prompt.service.js';
import { CreateSupportMessageDto } from './dto/create-support-message.dto.js';
import { TriageResultDto } from './dto/triage-result.dto.js';

export interface SupportMessageRecord {
  id: string;
  message: string;
  customerName?: string;
  phone?: string;
  triage: TriageResultDto;
  status: 'pending' | 'classified';
  createdAt: string;
}

const FALLBACK: TriageResultDto = {
  category: 'other',
  confidence: 0,
  reason: 'Classification unavailable; queued for manual review.',
  fallback: true,
};

@Injectable()
export class SupportService {
  private readonly logger = new Logger(SupportService.name);
  private readonly records = new Map<string, SupportMessageRecord>();

  constructor(
    @Inject(AI_SERVICE) private readonly ai: AiService,
    private readonly prompt: TriagePromptService,
  ) {}

  create(input: CreateSupportMessageDto): SupportMessageRecord {
    const id = randomUUID();
    const record: SupportMessageRecord = {
      id,
      message: input.message,
      ...(input.customerName ? { customerName: input.customerName } : {}),
      ...(input.phone ? { phone: input.phone } : {}),
      triage: { ...FALLBACK },
      status: 'pending',
      createdAt: new Date().toISOString(),
    };
    this.records.set(id, record);
    setImmediate(() => void this.classify(record));
    return record;
  }

  find(id: string): SupportMessageRecord | undefined {
    return this.records.get(id);
  }

  private async classify(record: SupportMessageRecord): Promise<void> {
    const startedAt = performance.now();
    let inputTokens = 0;
    let outputTokens = 0;
    try {
      const result = await this.ai.classify({
        systemPrompt: this.prompt.systemPrompt,
        message: this.removePersonalData(record.message, record.customerName),
      });
      inputTokens = result.inputTokens;
      outputTokens = result.outputTokens;
      const parsed: unknown = JSON.parse(result.content);
      if (!parsed || typeof parsed !== 'object') throw new Error('Triage result must be a JSON object');
      const candidate = parsed as Record<string, unknown>;
      if (typeof candidate.category !== 'string' || !this.isCategory(candidate.category)) {
        throw new Error('Triage result used an unsupported category');
      }
      const dto = plainToInstance(TriageResultDto, {
        category: candidate.category,
        confidence: candidate.confidence,
        reason: typeof candidate.reason === 'string' ? candidate.reason.slice(0, 240) : '',
        fallback: false,
      });
      if ((await validate(dto)).length > 0) throw new Error('Triage result failed DTO validation');
      record.triage = dto;
    } catch (error) {
      record.triage = { ...FALLBACK };
      const errorType = error instanceof SyntaxError
        ? 'invalid_json'
        : error instanceof Error && error.message.includes('unsupported category')
          ? 'unsupported_category'
          : error instanceof Error && error.message.includes('DTO validation')
            ? 'invalid_result'
            : 'provider_or_classification_error';
      this.logger.warn({ errorType }, 'Using support triage fallback');
    } finally {
      record.status = 'classified';
      this.logger.log({
        latency_ms: Math.round(performance.now() - startedAt),
        input_tokens: inputTokens,
        output_tokens: outputTokens,
        fallback: record.triage.fallback,
      }, 'Support triage complete');
    }
  }

  private isCategory(value: string): value is TriageCategory {
    return ['order_status', 'delivery', 'payment', 'account', 'food_quality', 'other'].includes(value);
  }

  private removePersonalData(message: string, customerName?: string): string {
    const withoutKnownName = customerName
      ? message.replace(new RegExp(escapeRegExp(customerName), 'giu'), '[NAME REDACTED]')
      : message;
    return withoutKnownName
      .replace(/\b(?:my name is|i am|i'm|name\s*:)\s+[\p{L}'-]+(?:\s+[\p{L}'-]+){0,2}/giu, '[NAME REDACTED]')
      .replace(/\b[\w.+-]+@[\w.-]+\.[A-Za-z]{2,}\b/gu, '[EMAIL REDACTED]')
      .replace(/(?:\+?\d[\d\s().-]{6,}\d)/gu, '[PHONE REDACTED]');
  }
}

function escapeRegExp(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}
