import { Injectable } from '@nestjs/common';

@Injectable()
export class AppService {
  getHello(): string {
    return 'Hello World!';
  }

  async getSlow(): Promise<string> {
    const configuredDelay = Number(process.env.SLOW_DELAY_MS);
    const delayMs = Number.isFinite(configuredDelay) && configuredDelay > 0 ? configuredDelay : 6000;
    await new Promise((resolve) => setTimeout(resolve, delayMs));
    return `Finished after ${delayMs}ms`;
  }
}
