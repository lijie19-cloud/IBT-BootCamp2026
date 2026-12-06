export class OrderNotFoundError extends Error {
  constructor(id: number) {
    super(`Order ${id} was not found`);
    this.name = 'OrderNotFoundError';
  }
}

export class RestaurantNotFoundForOrdersError extends Error {
  constructor(id: number) {
    super(`Restaurant ${id} was not found. Choose a restaurant from the list.`);
    this.name = 'RestaurantNotFoundForOrdersError';
  }
}

export class RestaurantClosedError extends Error {
  constructor(id: number) {
    super(`Restaurant ${id} is closed. Choose an open restaurant to place your order.`);
    this.name = 'RestaurantClosedError';
  }
}

export class DishNotFoundForOrderError extends Error {
  constructor(id: number) {
    super(`Dish ${id} was not found. Choose a dish from the restaurant's menu.`);
    this.name = 'DishNotFoundForOrderError';
  }
}

export class DishNotOnRestaurantMenuError extends Error {
  constructor(dishId: number, restaurantId: number) {
    super(`Dish ${dishId} is not on restaurant ${restaurantId}'s menu. Choose dishes from that restaurant.`);
    this.name = 'DishNotOnRestaurantMenuError';
  }
}

export class InvalidTransitionError extends Error {
  constructor(from: string, to: string) {
    super(`Order status cannot change from ${from} to ${to}. Refresh the order and choose an allowed next status.`);
    this.name = 'InvalidTransitionError';
  }
}
