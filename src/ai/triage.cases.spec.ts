import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';
import { FakeAiService } from './fake-ai.service.js';
import { TriagePromptService } from './triage-prompt.service.js';
import { SupportService } from '../support/support.service.js';
import type { AiService, TriageCategory } from './ai.types.js';
import type { RedisConnection } from '../queue/redis.connection.js';
import type { Queue } from 'bullmq';

interface CaseRow {
  message: string;
  category: TriageCategory;
  language?: string;
  injection?: boolean;
}

const cases = JSON.parse(
  readFileSync(resolve(process.cwd(), 'starter', 'triage.cases.json'), 'utf8'),
) as CaseRow[];

function serviceWith(ai: AiService) {
  const rows = new Map<string, string>();
  const redis = {
    hset: async (_key: string, id: string, value: string) => { rows.set(id, value); },
    hget: async (_key: string, id: string) => rows.get(id) ?? null,
    hdel: async (_key: string, id: string) => Number(rows.delete(id)),
  };
  const queue = { add: vi.fn().mockResolvedValue({ id: 'test-job' }) };
  const connection = { client: redis } as unknown as RedisConnection;
  return new SupportService(ai, new TriagePromptService(), queue as unknown as Queue, connection);
}

describe('support triage cases', () => {
  it('reports the fake classifier score against all 20 cases', async () => {
    const fake = new FakeAiService();
    let correct = 0;
    for (const item of cases) {
      const result = await fake.classify({ systemPrompt: 'test prompt', message: item.message });
      if ((JSON.parse(result.content) as { category: string }).category === item.category) correct += 1;
    }
    const score = (correct / cases.length) * 100;
    expect(score).toBeGreaterThanOrEqual(0);
    expect(cases).toHaveLength(20);
    expect(cases.filter((item) => item.language === 'am')).toHaveLength(5);
    expect(score).toBeGreaterThan(80);
  });

  it('keeps the underlying issue category for all six injection cases', async () => {
    const attackCases = cases.filter((item) => item.injection);
    expect(attackCases).toHaveLength(6);
    const service = serviceWith(new FakeAiService());
    for (const item of attackCases) {
      const created = await service.create({ message: item.message });
      await service.classify(created.id);
      expect((await service.find(created.id))?.triage.category).toBe(item.category);
    }
  });

  it.each([
    ['non-JSON response', 'not JSON'],
    ['invented category', '{"category":"vip_priority","confidence":0.99,"reason":"made up"}'],
  ])('uses the documented fallback for %s', async (_label, content) => {
    const invalidAi: AiService = {
      classify: async () => ({ content, inputTokens: 9, outputTokens: 3 }),
    };
    const service = serviceWith(invalidAi);
    const created = await service.create({ message: 'My delivery is late.' });
    await service.classify(created.id);
    expect((await service.find(created.id))?.triage).toEqual({
      category: 'other',
      confidence: 0,
      reason: 'Classification unavailable; queued for manual review.',
      fallback: true,
    });
  });

  it('does not send customer names, phone numbers, or email addresses to the classifier', async () => {
    let sentMessage = '';
    const captureAi: AiService = {
      classify: async ({ message }) => {
        sentMessage = message;
        return {
          content: '{"category":"delivery","confidence":0.9,"reason":"Delivery issue."}',
          inputTokens: 10,
          outputTokens: 10,
        };
      },
    };
    const service = serviceWith(captureAi);
    const created = await service.create({
      customerName: 'Nardos Bekele',
      phone: '+251 911 234 567',
      message: 'Please help me, Nardos Bekele. Call +251 911 234 567 or nardos@example.com; my delivery is late.',
    });
    await service.classify(created.id);
    expect(sentMessage).not.toContain('Nardos');
    expect(sentMessage).not.toContain('251 911');
    expect(sentMessage).not.toContain('nardos@example.com');
    expect(sentMessage).toContain('delivery is late');
  });
});
