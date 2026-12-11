import { Module } from '@nestjs/common';
import { DishesModule } from '../dishes/dishes.module.js';
import { RestaurantsModule } from '../restaurants/restaurants.module.js';
import {
  STORAGE_SERVICE,
  LocalStorageService,
} from '../storage/storage.service.js';
import { ImageUploadPolicyGuard } from './image-upload-policy.guard.js';
import { ImageUploadService } from './image-upload.service.js';
import { UploadsController } from './uploads.controller.js';

@Module({
  imports: [RestaurantsModule, DishesModule],
  controllers: [UploadsController],
  providers: [
    ImageUploadService,
    ImageUploadPolicyGuard,
    LocalStorageService,
    { provide: STORAGE_SERVICE, useExisting: LocalStorageService },
  ],
})
export class UploadsModule {}
