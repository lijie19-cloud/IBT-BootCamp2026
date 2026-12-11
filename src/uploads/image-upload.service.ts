import {
  Inject,
  Injectable,
  UnprocessableEntityException,
} from '@nestjs/common';
import { randomUUID } from 'node:crypto';
import sharp from 'sharp';
import { DISH_REPOSITORY } from '../dishes/dish.repository.js';
import type { DishRepository } from '../dishes/dish.repository.js';
import { RESTAURANT_REPOSITORY } from '../restaurants/restaurant.repository.js';
import type { RestaurantRepository } from '../restaurants/restaurant.repository.js';
import { STORAGE_SERVICE } from '../storage/storage.service.js';
import type { StorageService } from '../storage/storage.service.js';
import { detectImageType } from './image-file.validators.js';

@Injectable()
export class ImageUploadService {
  constructor(
    @Inject(RESTAURANT_REPOSITORY)
    private readonly restaurants: RestaurantRepository,
    @Inject(DISH_REPOSITORY) private readonly dishes: DishRepository,
    @Inject(STORAGE_SERVICE) private readonly storage: StorageService,
  ) {}

  async upload(resource: 'restaurant' | 'dish', id: number, input: Buffer) {
    const detected = detectImageType(input);
    if (!detected)
      throw new UnprocessableEntityException('Unsupported image contents');

    let fullImage: Buffer;
    let thumbnail: Buffer;
    try {
      fullImage = await sharp(input, { failOn: 'error' })
        .rotate()
        .resize(1200, 800, { fit: 'cover' })
        .webp()
        .toBuffer();
      thumbnail = await sharp(input, { failOn: 'error' })
        .rotate()
        .resize(320, 240, { fit: 'cover' })
        .webp()
        .toBuffer();
    } catch {
      throw new UnprocessableEntityException(
        'File contents are not a decodable image',
      );
    }

    const base = randomUUID();
    const imageKey = `${base}.webp`;
    const imageThumbnailKey = `${base}-thumb.webp`;
    const saved: string[] = [];
    let previous: { imageKey?: string; imageThumbnailKey?: string } | undefined;
    try {
      await this.storage.store(imageKey, fullImage);
      saved.push(imageKey);
      await this.storage.store(imageThumbnailKey, thumbnail);
      saved.push(imageThumbnailKey);

      if (resource === 'restaurant') {
        const restaurant = this.restaurants.byId(id);
        if (!restaurant)
          throw new Error('Restaurant disappeared during upload');
        previous = restaurant;
        this.restaurants.save({ ...restaurant, imageKey, imageThumbnailKey });
      } else {
        const dish = this.dishes.byId(id);
        if (!dish) throw new Error('Dish disappeared during upload');
        previous = dish;
        this.dishes.save({ ...dish, imageKey, imageThumbnailKey });
      }
    } catch (error) {
      await Promise.allSettled(saved.map((key) => this.storage.delete(key)));
      throw error;
    }

    const oldKeys = [previous?.imageKey, previous?.imageThumbnailKey].filter(
      (key): key is string => !!key,
    );
    await Promise.all(oldKeys.map((key) => this.storage.delete(key)));
    return { id, imageKey, imageThumbnailKey };
  }
}
