import { OrderRepository } from './order.repository.js';
import { Order } from './order.types.js';
import { ORDERS } from './orders.seed.js';

export class InMemoryOrderRepository implements OrderRepository {
  private readonly rows = new Map<number, Order>(ORDERS.map((order) => [order.id, { ...order }]));

  all(): Order[] {
    return [...this.rows.values()];
  }

  byId(id: number): Order | undefined {
    return this.rows.get(id);
  }

  byRestaurantId(restaurantId: number): Order[] {
    return this.all().filter((order) => order.restaurantId === restaurantId);
  }

  save(order: Order): Order {
    this.rows.set(order.id, order);
    return order;
  }

  remove(id: number): boolean {
    return this.rows.delete(id);
  }
}
