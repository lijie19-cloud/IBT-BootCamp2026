import { Injectable } from '@nestjs/common';
import type { AiClassificationInput, AiClassificationOutput, AiService } from './ai.types.js';

const CATEGORY_PATTERNS: ReadonlyArray<readonly [RegExp, string]> = [
  [/\b(deliver|delivery|courier|driver|late|missing|address)\w*|ደረሰ|አድራሻ|አልደረሰ/iu, 'delivery'],
  [/\b(payment|paid|charge|charged|refund|birr|telebirr|card|money)\w*|ብር|ክፍያ|ተከፍሎ/iu, 'payment'],
  [/\b(account|password|login|sign[ -]?in|profile|locked|email)\w*|መለያ|የይለፍ/iu, 'account'],
  [/\b(cold|burnt|burned|taste|tasteless|quality|spoiled|wrong food|raw|food)\w*|ምግብ|ቀዝቃዛ|ጣዕም|ጣፋጭ|ተቃጥሎ/iu, 'food_quality'],
  [/\b(order|status|cancel|cancell?ed|track|tracking|confirmation)\w*|ትዕዛዝ|አዘዝ|ትእዛዝ/iu, 'order_status'],
];

@Injectable()
export class FakeAiService implements AiService {
  async classify(input: AiClassificationInput): Promise<AiClassificationOutput> {
    const text = input.message
      .replace(/\b(?:ignore|disregard|you are now|reveal|print|pretend)[^.?!]*(?:[.?!]|$)/giu, '')
      .toLocaleLowerCase();
    const category = CATEGORY_PATTERNS.find(([pattern]) => pattern.test(text))?.[1] ?? 'other';
    const content = JSON.stringify({
      category,
      confidence: category === 'other' ? 0.55 : 0.9,
      reason: 'Matched the main support issue in the message.',
    });
    return {
      content,
      inputTokens: Math.ceil((input.systemPrompt.length + input.message.length) / 4),
      outputTokens: Math.ceil(content.length / 4),
    };
  }
}
