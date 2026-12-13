import { Module } from '@nestjs/common';
import { ConsoleMailerService, MAILER } from './mailer.service.js';

@Module({
  providers: [{ provide: MAILER, useClass: ConsoleMailerService }],
  exports: [MAILER],
})
export class MailModule {}
