import { Injectable, OnModuleDestroy } from '@nestjs/common';
import { Redis } from 'ioredis';
import { appConfig } from '../config/configuration.js';

@Injectable()
export class RedisConnection implements OnModuleDestroy {
  readonly client = new Redis(appConfig.redisUrl, {
    maxRetriesPerRequest: null,
    enableReadyCheck: true,
  });

  async onModuleDestroy(): Promise<void> {
    if (this.client.status !== 'end') await this.client.quit();
  }
}
