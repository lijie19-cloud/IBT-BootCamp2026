import { Order, OrderStatus } from './order.types.js';

export const ORDER_REPOSITORY = Symbol('ORDER_REPOSITORY');

export interface OrderRepository {
  all(): Order[];
  byId(id: number): Order | undefined;
  byRestaurantId(restaurantId: number): Order[];
  save(order: Order): Order;
  remove(id: number): boolean;
}

export type OrderFilters = {
  status?: OrderStatus;
  area?: string;
};
