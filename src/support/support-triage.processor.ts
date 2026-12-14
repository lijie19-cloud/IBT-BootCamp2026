import { OnWorkerEvent, Processor, WorkerHost } from '@nestjs/bullmq';
import type { Job } from 'bullmq';
import { Logger } from '@nestjs/common';
import { SupportService } from './support.service.js';

@Processor('support-triage', { concurrency: 5 })
export class SupportTriageProcessor extends WorkerHost {
  private readonly logger = new Logger(SupportTriageProcessor.name);

  constructor(private readonly support: SupportService) { super(); }

  async process(job: Job<{ id: string }>): Promise<void> {
    if (job.name !== 'triage-message') throw new Error(`Unknown support job: ${job.name}`);
    await this.support.classify(job.data.id);
  }

  @OnWorkerEvent('completed')
  onCompleted(job: Job<{ id: string }>): void {
    this.logger.log({ jobId: job.id, jobName: job.name, attemptsMade: job.attemptsMade }, 'Queue job completed');
  }

  @OnWorkerEvent('failed')
  async onFailed(job: Job<{ id: string }> | undefined, error: Error): Promise<void> {
    this.logger.error({ jobId: job?.id, jobName: job?.name, attemptsMade: job?.attemptsMade, errorName: error.name }, 'Queue job failed');
    if (job && job.attemptsMade >= (job.opts.attempts ?? 1)) {
      await this.support.markFallback(job.data.id);
    }
  }
}
