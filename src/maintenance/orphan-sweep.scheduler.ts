import { Injectable, Logger } from '@nestjs/common';
import { InjectQueue } from '@nestjs/bullmq';
import { Cron } from '@nestjs/schedule';
import { Queue } from 'bullmq';

const TIME_ZONE = 'Africa/Addis_Ababa';

@Injectable()
export class OrphanSweepScheduler {
  private readonly logger = new Logger(OrphanSweepScheduler.name);

  constructor(@InjectQueue('maintenance') private readonly queue: Queue) {}

  @Cron('0 0 * * 0', { timeZone: TIME_ZONE })
  async enqueueWeeklySweep(): Promise<void> {
    const date = new Intl.DateTimeFormat('en-CA', {
      timeZone: TIME_ZONE, year: 'numeric', month: '2-digit', day: '2-digit',
    }).format(new Date());
    const jobId = `sweep-orphans-${date}`;
    await this.queue.add('sweep-orphans', {}, {
      jobId,
      attempts: 5,
      backoff: { type: 'exponential', delay: 60_000 },
      removeOnComplete: false,
      removeOnFail: false,
    });
    this.logger.log({ jobId, timeZone: TIME_ZONE }, 'Weekly orphan sweep enqueued');
  }
}
