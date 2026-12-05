export class OrderNotFoundError extends Error {
  constructor(id: number) {
    super(`Order ${id} was not found`);
    this.name = 'OrderNotFoundError';
  }
}

export class RestaurantNotFoundForOrdersError extends Error {
  constructor(id: number) {
    super(`Restaurant ${id} was not found`);
    this.name = 'RestaurantNotFoundForOrdersError';
  }
}
