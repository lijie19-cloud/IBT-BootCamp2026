import {
  CanActivate,
  ExecutionContext,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import type { Request } from 'express';
import type { SafeUser } from '../auth/user.types.js';
import { DISH_REPOSITORY } from '../dishes/dish.repository.js';
import type { DishRepository } from '../dishes/dish.repository.js';
import { RESTAURANT_REPOSITORY } from '../restaurants/restaurant.repository.js';
import type { RestaurantRepository } from '../restaurants/restaurant.repository.js';
import { Reflector } from '@nestjs/core';
import { Inject } from '@nestjs/common';

export const IMAGE_UPLOAD_RESOURCE = 'image-upload-resource';
type Resource = 'restaurant' | 'dish';
type ImageRequest = Request & { user: SafeUser };

@Injectable()
export class ImageUploadPolicyGuard implements CanActivate {
  constructor(
    private readonly reflector: Reflector,
    @Inject(RESTAURANT_REPOSITORY)
    private readonly restaurants: RestaurantRepository,
    @Inject(DISH_REPOSITORY) private readonly dishes: DishRepository,
  ) {}

  canActivate(context: ExecutionContext): boolean {
    const resource = this.reflector.get<Resource>(
      IMAGE_UPLOAD_RESOURCE,
      context.getHandler(),
    );
    const request = context.switchToHttp().getRequest<ImageRequest>();
    const id = Number(request.params.id);
    if (!Number.isSafeInteger(id) || id < 1) return true;
    if (!request.user?.restaurantId) throw new NotFoundException();

    const ownerRestaurantId =
      resource === 'restaurant'
        ? this.restaurants.byId(id)?.id
        : this.dishes.byId(id)?.restaurantId;
    if (ownerRestaurantId !== request.user.restaurantId)
      throw new NotFoundException();
    return true;
  }
}
