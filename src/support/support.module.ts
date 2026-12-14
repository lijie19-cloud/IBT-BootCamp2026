import { Module } from '@nestjs/common';
import { AiModule } from '../ai/ai.module.js';
import { SupportController } from './support.controller.js';
import { SupportService } from './support.service.js';
import { BullModule } from '@nestjs/bullmq';
import { SupportTriageProcessor } from './support-triage.processor.js';

@Module({ imports: [AiModule, BullModule.registerQueue({ name: 'support-triage' })], controllers: [SupportController], providers: [SupportService, SupportTriageProcessor] })
export class SupportModule {}
