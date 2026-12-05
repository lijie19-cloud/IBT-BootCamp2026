import { DishRepository } from './dish.repository.js';

import { RestaurantRepository } from '../restaurants/restaurant.repository.js';

import { Dish } from './dish.types.js';
import { CreateDishDto } from './dto/create-dish.dto.js';
import { FindDishesQuery } from './dto/find-dishes-query.dto.js';

import {
  DishNotFoundError,
  RestaurantNotFoundForDishError,
} from './dish.errors.js';

export class DishesService {
  constructor(
    private readonly dishRepository: DishRepository,
    private readonly restaurantRepository: RestaurantRepository,
  ) {}

  findAll(query: FindDishesQuery): Partial<Dish>[] {
    const rows = query.restaurantId === undefined
      ? this.dishRepository.all()
      : this.dishRepository.all().filter((dish) => query.restaurantId!.includes(dish.restaurantId));
    if (!query.fields) return rows;
    return rows.map((dish) => Object.fromEntries(query.fields!.map((field) => [field, dish[field as keyof Dish]])) as Partial<Dish>);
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
