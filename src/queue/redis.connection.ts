import { Injectable, Logger, OnModuleDestroy } from '@nestjs/common';
import { Redis } from 'ioredis';
import { appConfig } from '../config/configuration.js';

@Injectable()
export class RedisConnection implements OnModuleDestroy {
  private readonly logger = new Logger(RedisConnection.name);
  private disconnected = false;
  readonly client = new Redis(appConfig.redisUrl, {
    maxRetriesPerRequest: null,
    enableReadyCheck: true,
  });

  constructor() {
    this.client.on('error', () => {
      if (this.disconnected) return;
      this.disconnected = true;
      this.logger.error('Redis connection lost. Check REDIS_URL and the Redis service.');
    });
    this.client.on('ready', () => {
      if (this.disconnected) this.logger.log('Redis connection restored.');
      this.disconnected = false;
    });
  }

  async onModuleDestroy(): Promise<void> {
    // QUIT can remain queued indefinitely while ioredis is reconnecting.
    if (this.client.status === 'ready') await this.client.quit();
    else this.client.disconnect();
  }
}
