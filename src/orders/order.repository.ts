import type { Order } from "./order.types";

export interface OrderRepository {
  byId(id: number): Order | undefined;
  all(): Order[];
  create(order: Omit<Order, "id" | "status" | "dishes">): Order;
}

export class InMemoryOrderRepository implements OrderRepository {
  private readonly orders: Map<number, Order>;
  private nextId: number;

  constructor(orders: readonly Order[] = []) {
    this.orders = new Map<number, Order>(
      orders.map((order): [number, Order] => [order.id, order]),
    );
    this.nextId = Math.max(1000, ...this.orders.keys()) + 1;
  }

  byId(id: number): Order | undefined {
    return this.orders.get(id);
  }

  all(): Order[] {
    return [...this.orders.values()];
  }

  create(input: Omit<Order, "id" | "status" | "dishes">): Order {
    const order: Order = { ...input, id: this.nextId++, status: "pending", dishes: [] };
    this.orders.set(order.id, order);
    return order;
  }
}
