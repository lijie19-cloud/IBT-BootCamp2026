import { DishRepository } from './dish.repository.js';

import { RestaurantRepository } from '../restaurants/restaurant.repository.js';

import { Dish } from './dish.types.js';
import { CreateDishDto } from './dto/create-dish.dto.js';

import {
  DishNotFoundError,
  RestaurantNotFoundForDishError,
} from './dish.errors.js';

export class DishesService {
  constructor(
    private readonly dishRepository: DishRepository,
    private readonly restaurantRepository: RestaurantRepository,
  ) {}

  findAll(restaurantId?: number): Dish[] {
    if (restaurantId !== undefined) {
      return this.dishRepository.byRestaurantId(restaurantId);
    }

    return this.dishRepository.all();
  }

  findOne(id: number): Dish {
    const dish = this.dishRepository.byId(id);

    if (!dish) {
      throw new DishNotFoundError(id);
    }

    return dish;
  }

  create(dto: CreateDishDto): Dish {
    const restaurant = this.restaurantRepository.byId(dto.restaurantId);

    if (!restaurant) {
      throw new RestaurantNotFoundForDishError(dto.restaurantId);
    }

    const id =
      Math.max(0, ...this.dishRepository.all().map((dish) => dish.id)) + 1;

    const dish: Dish = {
      id,
      name: dto.name,
      priceSantim: dto.priceSantim,
      restaurantId: dto.restaurantId,
    };

    return this.dishRepository.save(dish);
  }
}
