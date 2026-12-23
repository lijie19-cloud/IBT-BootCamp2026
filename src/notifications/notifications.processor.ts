import { Processor, WorkerHost, OnWorkerEvent } from '@nestjs/bullmq';
import { Injectable } from '@nestjs/common';
import type { Job } from 'bullmq';
import { PinoLogger } from 'nestjs-pino';
import { NOTIFICATIONS_QUEUE, NotificationsService } from './notifications.service.js';
import { RedisConnection } from '../queue/redis.connection.js';
import type { Order } from '../orders/order.types.js';

type NotificationData = { order: Order; requestId?: string };

@Injectable()
@Processor(NOTIFICATIONS_QUEUE, { concurrency: 5 })
export class NotificationsProcessor extends WorkerHost {
  constructor(
    private readonly redisConnection: RedisConnection,
    private readonly notifications: NotificationsService,
    private readonly logger: PinoLogger,
  ) { super(); }

  async process(job: Job<NotificationData>): Promise<void> {
    if (job.name === 'order-status-changed') {
      this.logger.info({ jobId: job.id, statusChange: job.data }, 'Order status change received');
      return;
    }
    if (job.name !== 'order-confirmation') throw new Error(`Unknown notification job: ${job.name}`);
    this.logger.info({ requestId: job.data.requestId, orderId: job.data.order.id, jobId: job.id }, 'Order confirmation started');
    const key = `notification-sent:${job.id}`;
    const redis = this.redisConnection.client;
    if (await redis.get(key)) {
      this.logger.info({ jobId: job.id, orderId: job.data.order.id }, 'Duplicate notification skipped');
      return;
    }
    const lockKey = `${key}:lock`;
    const lock = `${process.pid}:${Date.now()}:${Math.random()}`;
    const acquired = await redis.set(lockKey, lock, 'PX', 30_000, 'NX');
    if (acquired !== 'OK') throw new Error('Notification is already being processed');
    try {
      if (await redis.get(key)) return;
      await this.notifications.deliverOrderConfirmation(job.data.order, String(job.id), job.data.requestId);
      // The durable mark is written only after the mailer accepts the send.
      await redis.set(key, new Date().toISOString());
    } finally {
      await redis.eval(
        "if redis.call('get', KEYS[1]) == ARGV[1] then return redis.call('del', KEYS[1]) else return 0 end",
        1, lockKey, lock,
      );
    }
  }

  @OnWorkerEvent('completed')
  onCompleted(job: Job<NotificationData>): void {
    this.logger.info({ requestId: job.data.requestId, jobId: job.id, jobName: job.name, durationMs: Date.now() - (job.processedOn ?? Date.now()), attemptsMade: job.attemptsMade }, 'Queue job completed');
  }

  @OnWorkerEvent('failed')
  onFailed(job: Job<NotificationData> | undefined, error: Error): void {
    this.logger.error({ jobId: job?.id, jobName: job?.name, attemptsMade: job?.attemptsMade, errorName: error.name }, 'Queue job failed');
  }
}
