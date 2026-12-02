import type { Order } from "./order.types";

export interface OrderRepository {
  byId(id: number): Order | undefined;
  all(): Order[];
}

export class InMemoryOrderRepository implements OrderRepository {
  private readonly orders: Map<number, Order>;

  constructor(orders: readonly Order[] = []) {
    this.orders = new Map<number, Order>(
      orders.map((order): [number, Order] => [order.id, order]),
    );
  }

  byId(id: number): Order | undefined {
    return this.orders.get(id);
  }

  all(): Order[] {
    return [...this.orders.values()];
  }
}
