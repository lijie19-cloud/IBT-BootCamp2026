import { Inject, Injectable, Logger } from '@nestjs/common';
import { randomUUID } from 'node:crypto';
import { validate } from 'class-validator';
import { plainToInstance } from 'class-transformer';
import { AI_SERVICE, type AiService, type TriageCategory } from '../ai/ai.types.js';
import { TriagePromptService } from '../ai/triage-prompt.service.js';
import { CreateSupportMessageDto } from './dto/create-support-message.dto.js';
import { TriageResultDto } from './dto/triage-result.dto.js';
import { InjectQueue } from '@nestjs/bullmq';
import { Queue } from 'bullmq';
import { RedisConnection } from '../queue/redis.connection.js';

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
  constructor(
    @Inject(AI_SERVICE) private readonly ai: AiService,
    private readonly prompt: TriagePromptService,
    @InjectQueue('support-triage') private readonly queue: Queue,
    private readonly redisConnection: RedisConnection,
  ) {}

  async create(input: CreateSupportMessageDto): Promise<SupportMessageRecord> {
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
    const redis = this.redisConnection.client;
    await redis.hset('support-messages', id, JSON.stringify(record));
    try {
      await this.queue.add('triage-message', { id }, {
        jobId: `support-triage-${id}`,
        attempts: 5,
        backoff: { type: 'exponential', delay: 1_000 },
        removeOnComplete: false,
        removeOnFail: false,
      });
    } catch (error) {
      await redis.hdel('support-messages', id);
      throw error;
    }
    return record;
  }

  async find(id: string): Promise<SupportMessageRecord | undefined> {
    const redis = this.redisConnection.client;
    const stored = await redis.hget('support-messages', id);
    return stored ? JSON.parse(stored) as SupportMessageRecord : undefined;
  }

  async classify(id: string): Promise<void> {
    const record = await this.find(id);
    if (!record || record.status === 'classified') return;
    const startedAt = performance.now();
    let inputTokens = 0;
    let outputTokens = 0;
    let providerFailure = false;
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
      if (errorType === 'provider_or_classification_error') {
        providerFailure = true;
        throw error;
      }
      this.logger.warn({ errorType }, 'Using support triage fallback');
    } finally {
      if (!providerFailure) {
        record.status = 'classified';
        this.logger.log({
          latency_ms: Math.round(performance.now() - startedAt),
          input_tokens: inputTokens,
          output_tokens: outputTokens,
          fallback: record.triage.fallback,
        }, 'Support triage complete');
        const redis = this.redisConnection.client;
        await redis.hset('support-messages', id, JSON.stringify(record));
      }
    }
  }

  async markFallback(id: string): Promise<void> {
    const record = await this.find(id);
    if (!record) return;
    record.status = 'classified';
    record.triage = { ...FALLBACK };
    const redis = this.redisConnection.client;
    await redis.hset('support-messages', id, JSON.stringify(record));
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
