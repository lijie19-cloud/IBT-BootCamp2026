import { Injectable } from '@nestjs/common';
import type { SafeUser } from '../auth/user.types.js';
import type { Dish } from './dish.types.js';

@Injectable()
export class DishPolicy {
  canUpdate(user: SafeUser, dish: Dish): boolean {
    return user.roles.includes('restaurant') && user.restaurantId !== undefined
      && user.restaurantId === dish.restaurantId;
  }
}
