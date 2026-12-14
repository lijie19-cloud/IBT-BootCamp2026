import { Injectable } from '@nestjs/common';
import { appConfig } from './config/configuration.js';

@Injectable()
export class AppService {
  getHello(): string {
    return 'Hello World!';
  }

  async getSlow(): Promise<string> {
    const delayMs = appConfig.slowDelayMs;
    await new Promise((resolve) => setTimeout(resolve, delayMs));
    return `Finished after ${delayMs}ms`;
  }
}
