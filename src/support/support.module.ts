import { Module } from '@nestjs/common';
import { AiModule } from '../ai/ai.module.js';
import { SupportController } from './support.controller.js';
import { SupportService } from './support.service.js';

@Module({ imports: [AiModule], controllers: [SupportController], providers: [SupportService] })
export class SupportModule {}
