import { Module } from '@nestjs/common';
import { BullModule } from '@nestjs/bullmq';
import { DishesModule } from '../dishes/dishes.module.js';
import { RestaurantsModule } from '../restaurants/restaurants.module.js';
import { STORAGE_SERVICE, LocalStorageService } from '../storage/storage.service.js';
import { MaintenanceProcessor } from './maintenance.processor.js';
import { OrphanSweepScheduler } from './orphan-sweep.scheduler.js';

@Module({
  imports: [BullModule.registerQueue({ name: 'maintenance' }), DishesModule, RestaurantsModule],
  providers: [
    MaintenanceProcessor,
    OrphanSweepScheduler,
    LocalStorageService,
    { provide: STORAGE_SERVICE, useExisting: LocalStorageService },
  ],
})
export class MaintenanceModule {}
