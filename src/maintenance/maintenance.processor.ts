import { OnWorkerEvent, Processor, WorkerHost } from '@nestjs/bullmq';
import { Inject, Injectable } from '@nestjs/common';
import type { Job } from 'bullmq';
import { PinoLogger } from 'nestjs-pino';
import { DISH_REPOSITORY } from '../dishes/dish.repository.js';
import type { DishRepository } from '../dishes/dish.repository.js';
import { RESTAURANT_REPOSITORY } from '../restaurants/restaurant.repository.js';
import type { RestaurantRepository } from '../restaurants/restaurant.repository.js';
import { STORAGE_SERVICE } from '../storage/storage.service.js';
import type { StorageService } from '../storage/storage.service.js';

@Injectable()
@Processor('maintenance', { concurrency: 1 })
export class MaintenanceProcessor extends WorkerHost {
  constructor(
    @Inject(STORAGE_SERVICE) private readonly storage: StorageService,
    @Inject(DISH_REPOSITORY) private readonly dishes: DishRepository,
    @Inject(RESTAURANT_REPOSITORY) private readonly restaurants: RestaurantRepository,
    private readonly logger: PinoLogger,
  ) { super(); }

  async process(job: Job): Promise<void> {
    if (job.name !== 'sweep-orphans') throw new Error(`Unknown maintenance job: ${job.name}`);
    const referenced = new Set<string>();
    for (const row of [...this.dishes.all(), ...this.restaurants.all()]) {
      if (row.imageKey) referenced.add(row.imageKey);
      if (row.imageThumbnailKey) referenced.add(row.imageThumbnailKey);
    }
    // Ignore files younger than one hour to avoid racing an upload's metadata write.
    const cutoff = Date.now() - 60 * 60 * 1000;
    const candidates = this.storage.listKeys ? await this.storage.listKeys() : [];
    let deleted = 0;
    for (const file of candidates) {
      if (file.modifiedAt < cutoff && !referenced.has(file.key)) {
        await this.storage.delete(file.key);
        deleted += 1;
      }
    }
    this.logger.info({ jobId: job.id, scanned: candidates.length, deleted }, 'Orphan sweep completed');
  }

  @OnWorkerEvent('completed')
  onCompleted(job: Job): void {
    this.logger.info({ jobId: job.id, jobName: job.name, durationMs: Date.now() - (job.processedOn ?? Date.now()), attemptsMade: job.attemptsMade }, 'Queue job completed');
  }

  @OnWorkerEvent('failed')
  onFailed(job: Job | undefined, error: Error): void {
    this.logger.error({ jobId: job?.id, jobName: job?.name, attemptsMade: job?.attemptsMade, errorName: error.name }, 'Queue job failed');
  }
}
