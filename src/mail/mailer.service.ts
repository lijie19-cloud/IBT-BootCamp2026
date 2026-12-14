import { mkdir, writeFile } from 'node:fs/promises';
import { randomUUID } from 'node:crypto';
import { createHash } from 'node:crypto';
import { access } from 'node:fs/promises';
import { Logger } from '@nestjs/common';

export interface SendMailInput {
  to: string;
  subject: string;
  html: string;
  text: string;
  idempotencyKey?: string;
}

export interface MailerService {
  send(input: SendMailInput): Promise<void>;
}

export const MAILER = Symbol('MAILER');

export function maskEmail(address: string): string {
  const separator = address.lastIndexOf('@');
  if (separator <= 0 || separator === address.length - 1) return '[invalid-email]';
  const local = address.slice(0, separator);
  const visible = local.length < 3 ? local[0] : local.slice(0, 3);
  return `${visible}***@${address.slice(separator + 1)}`;
}

export class ConsoleMailerService implements MailerService {
  private readonly logger = new Logger(ConsoleMailerService.name);

  async send(input: SendMailInput): Promise<void> {
    this.logger.log(`to=${maskEmail(input.to)} subject="${input.subject}"`);
    await mkdir('./tmp/mail', { recursive: true });
    const fileName = input.idempotencyKey
      ? `${createHash('sha256').update(input.idempotencyKey).digest('hex')}.html`
      : `${randomUUID()}.html`;
    const path = `./tmp/mail/${fileName}`;
    try {
      await access(path);
      return;
    } catch {
      // No prior delivery record exists; create it atomically below.
    }
    try {
      await writeFile(path, input.html, { encoding: 'utf8', flag: 'wx' });
    } catch (error) {
      if ((error as NodeJS.ErrnoException).code !== 'EEXIST') throw error;
    }
  }
}

/** Used by reliability checks to model a provider outage. */
export class BrokenMailerService implements MailerService {
  async send(_input: SendMailInput): Promise<void> {
    throw new Error('Mail provider unavailable');
  }
}
