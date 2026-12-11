import sharp from 'sharp';
import { ImageUploadService } from './image-upload.service.js';
import type { RestaurantRepository } from '../restaurants/restaurant.repository.js';
import type { Restaurant } from '../restaurants/restaurant.types.js';
import type { StorageService } from '../storage/storage.service.js';

describe('ImageUploadService', () => {
  const source = () =>
    sharp({
      create: {
        width: 1600,
        height: 1200,
        channels: 3,
        background: { r: 230, g: 80, b: 20 },
      },
    })
      .png()
      .toBuffer();

  it('stores 1200x800 and 320x240 WebP variants without EXIF', async () => {
    const restaurant = {
      id: 1,
      name: 'Test',
      area: 'Bole',
      isOpen: true,
    } satisfies Restaurant;
    const rows = new Map([[1, restaurant]]);
    const files = new Map<string, Buffer>();
    const storage: StorageService = {
      store: vi.fn(async (key, value) => {
        files.set(key, value);
      }),
      read: vi.fn(async (key) => files.get(key)!),
      delete: vi.fn(async (key) => {
        files.delete(key);
      }),
    };
    const restaurants = {
      byId: (id: number) => rows.get(id),
      save: (row: Restaurant) => {
        rows.set(row.id, row);
        return row;
      },
    } as RestaurantRepository;
    const service = new ImageUploadService(restaurants, {} as never, storage);

    const result = await service.upload('restaurant', 1, await source());
    const full = await sharp(files.get(result.imageKey)!).metadata();
    const thumb = await sharp(files.get(result.imageThumbnailKey)!).metadata();

    expect(full).toMatchObject({ format: 'webp', width: 1200, height: 800 });
    expect(thumb).toMatchObject({ format: 'webp', width: 320, height: 240 });
    expect(full.exif).toBeUndefined();
    expect(thumb.exif).toBeUndefined();
    expect(files.get(result.imageThumbnailKey)!.length).toBeLessThan(
      files.get(result.imageKey)!.length,
    );
    expect(rows.get(1)).toMatchObject(result);
  });

  it('replaces old keys and cleans up new files after a failed repository write', async () => {
    const restaurant = {
      id: 1,
      name: 'Test',
      area: 'Bole',
      isOpen: true,
      imageKey: 'old.webp',
      imageThumbnailKey: 'old-thumb.webp',
    } satisfies Restaurant;
    const rows = new Map([[1, restaurant]]);
    const files = new Map<string, Buffer>([
      ['old.webp', Buffer.from('old')],
      ['old-thumb.webp', Buffer.from('old')],
    ]);
    const storage: StorageService = {
      store: vi.fn(async (key, value) => {
        files.set(key, value);
      }),
      read: vi.fn(async (key) => files.get(key)!),
      delete: vi.fn(async (key) => {
        files.delete(key);
      }),
    };
    const restaurants = {
      byId: (id: number) => rows.get(id),
      save: (row: Restaurant) => {
        rows.set(row.id, row);
        return row;
      },
    } as RestaurantRepository;
    const service = new ImageUploadService(restaurants, {} as never, storage);

    const replacement = await service.upload('restaurant', 1, await source());
    expect(files.size).toBe(2);
    expect(files.has(replacement.imageKey)).toBe(true);
    expect(files.has(replacement.imageThumbnailKey)).toBe(true);
    expect(files.has('old.webp')).toBe(false);
    expect(files.has('old-thumb.webp')).toBe(false);

    const failingStorageFiles = new Map<string, Buffer>();
    const failingStorage: StorageService = {
      store: vi.fn(async (key, value) => {
        failingStorageFiles.set(key, value);
      }),
      read: vi.fn(async (key) => failingStorageFiles.get(key)!),
      delete: vi.fn(async (key) => {
        failingStorageFiles.delete(key);
      }),
    };
    const failingRepository = {
      byId: () => restaurant,
      save: () => {
        throw new Error('write failed');
      },
    } as unknown as RestaurantRepository;
    const failingService = new ImageUploadService(
      failingRepository,
      {} as never,
      failingStorage,
    );

    await expect(
      failingService.upload('restaurant', 1, await source()),
    ).rejects.toThrow('write failed');
    expect(failingStorageFiles.size).toBe(0);
  });
});
