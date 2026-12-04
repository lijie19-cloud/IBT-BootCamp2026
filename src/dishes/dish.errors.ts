export class DishNotFoundError extends Error {
  constructor(public readonly id: number) {
    super(`Dish with ID ${id} was not found`);

    this.name = 'DishNotFoundError';
  }
}

export class RestaurantNotFoundForDishError extends Error {
  constructor(public readonly restaurantId: number) {
    super(`Restaurant with ID ${restaurantId} was not found`);

    this.name = 'RestaurantNotFoundForDishError';
  }
}
