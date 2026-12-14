export const TRIAGE_CATEGORIES = [
  'order_status',
  'delivery',
  'payment',
  'account',
  'food_quality',
  'other',
] as const;

export type TriageCategory = (typeof TRIAGE_CATEGORIES)[number];

export interface AiClassificationInput {
  systemPrompt: string;
  message: string;
}

export interface AiClassificationOutput {
  content: string;
  inputTokens: number;
  outputTokens: number;
}

export interface AiService {
  classify(input: AiClassificationInput): Promise<AiClassificationOutput>;
}

export const AI_SERVICE = Symbol('AI_SERVICE');
