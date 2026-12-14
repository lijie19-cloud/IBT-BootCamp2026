import { Module } from '@nestjs/common';
import { BrokenMailerService, ConsoleMailerService, MAILER } from './mailer.service.js';

@Module({
  providers: [{
    provide: MAILER,
    useFactory: () => process.env.MAILER_MODE === 'broken'
      ? new BrokenMailerService()
      : new ConsoleMailerService(),
  }],
  exports: [MAILER],
})
export class MailModule {}
