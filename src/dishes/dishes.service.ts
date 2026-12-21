import { EventEmitter2 } from '@nestjs/event-emitter';
import type { DishUpdatedEvent } from './dish.events.js';
import { DishRepository } from './dish.repository.js';

import { RestaurantRepository } from '../restaurants/restaurant.repository.js';

import { Dish } from './dish.types.js';
import { CreateDishDto } from './dto/create-dish.dto.js';
import { FindDishesQuery } from './dto/find-dishes-query.dto.js';
import { UpdateDishDto } from './dto/update-dish.dto.js';
import type { SafeUser } from '../auth/user.types.js';
import { DishPolicy } from './dish.policy.js';
import { paginate, type Page, type PaginationQuery } from '../common/pagination.js';

import {
  DishNotFoundError,
  RestaurantNotFoundForDishError,
} from './dish.errors.js';

export class DishesService {
  constructor(
    private readonly dishRepository: DishRepository,
    private readonly restaurantRepository: RestaurantRepository,
    private readonly policy: DishPolicy = new DishPolicy(),
    private readonly events?: EventEmitter2,
  ) {}

  findAll(query: FindDishesQuery): Page<Partial<Dish>> {
    const rows = query.restaurantId === undefined
      ? this.dishRepository.all()
      : this.dishRepository.all().filter((dish) => query.restaurantId!.includes(dish.restaurantId));
    const projected = !query.fields ? rows :
      rows.map((dish) => Object.fromEntries(query.fields!.map((field) => [field, dish[field as keyof Dish]])) as Partial<Dish>);
    return paginate(projected, query);
  }

  findOne(id: number): Dish {
    const dish = this.dishRepository.byId(id);

    if (!dish) {
      throw new DishNotFoundError(id);
    }

    return dish;
  }

  forRestaurant(id: number, query: PaginationQuery): Page<Dish> {
    if (!this.restaurantRepository.byId(id)) {
      throw new RestaurantNotFoundForDishError(id);
    }
    return paginate(this.dishRepository.byRestaurantId(id), query);
  }

  create(dto: CreateDishDto, user: SafeUser): Dish {
    if (user.restaurantId !== dto.restaurantId) {
      throw new RestaurantNotFoundForDishError(dto.restaurantId);
    }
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

  update(id: number, dto: UpdateDishDto, user: SafeUser): Dish {
    const dish = this.findOne(id);
    if (!this.policy.canUpdate(user, dish)) {
      throw new DishNotFoundError(id);
    }
    const updated = this.dishRepository.save({
      ...dish,
      ...(dto.name === undefined ? {} : { name: dto.name }),
      ...(dto.priceSantim === undefined ? {} : { priceSantim: dto.priceSantim }),
    });
    const event: DishUpdatedEvent = { dishId: updated.id, restaurantId: updated.restaurantId, name: updated.name, priceSantim: updated.priceSantim };
    this.events?.emit('dish.updated', event);
    return updated;
  }
}
