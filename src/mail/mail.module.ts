import { Module } from '@nestjs/common';
import { BrokenMailerService, ConsoleMailerService, MAILER } from './mailer.service.js';
import { appConfig } from '../config/configuration.js';

@Module({
  providers: [{
    provide: MAILER,
    useFactory: () => appConfig.mailerMode === 'broken'
      ? new BrokenMailerService()
      : new ConsoleMailerService(),
  }],
  exports: [MAILER],
})
export class MailModule {}
