import { Module } from '@nestjs/common';
import { AI_SERVICE } from './ai.types.js';
import { FakeAiService } from './fake-ai.service.js';
import { ProviderAiService } from './provider-ai.service.js';
import { TriagePromptService } from './triage-prompt.service.js';
import { appConfig } from '../config/configuration.js';

@Module({
  providers: [
    TriagePromptService,
    FakeAiService,
    ProviderAiService,
    {
      provide: AI_SERVICE,
      useFactory: (fake: FakeAiService, provider: ProviderAiService) =>
        appConfig.aiProviderToken ? provider : fake,
      inject: [FakeAiService, ProviderAiService],
    },
  ],
  exports: [AI_SERVICE, TriagePromptService],
})
export class AiModule {}
