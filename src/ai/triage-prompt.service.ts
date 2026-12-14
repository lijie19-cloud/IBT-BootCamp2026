import { Injectable } from '@nestjs/common';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';

@Injectable()
export class TriagePromptService {
  readonly systemPrompt: string;

  constructor() {
    this.systemPrompt = readFileSync(
      resolve(process.cwd(), 'prompts', 'triage.system.md'),
      'utf8',
    ).trim();
    if (!this.systemPrompt) throw new Error('Triage system prompt is empty');
  }
}
