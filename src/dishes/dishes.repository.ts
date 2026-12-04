import { DishRepository } from './dish.repository.js';
import { Dish } from './dish.types.js';
import { DISHES } from './dishes.seed.js';

export class InMemoryDishRepository implements DishRepository {
  private readonly rows = new Map<number, Dish>(
    DISHES.map((dish) => [dish.id, dish]),
  );

  all(): Dish[] {
    return [...this.rows.values()];
  }

  byId(id: number): Dish | undefined {
    return this.rows.get(id);
  }

  byRestaurantId(restaurantId: number): Dish[] {
    return this.all().filter((dish) => dish.restaurantId === restaurantId);
  }

  save(dish: Dish): Dish {
    this.rows.set(dish.id, dish);

    return dish;
  }
}
