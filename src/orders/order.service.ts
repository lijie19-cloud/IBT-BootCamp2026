import { OrderNotFoundError } from "./order.errors";
import type { OrderRepository } from "./order.repository";
import { DELIVERY_AREAS, type Area, type Order } from "./order.types";

export class OrderService {
  constructor(private readonly repository: OrderRepository) {}

  find(id: number): Order {
    const order = this.repository.byId(id);
    if (order === undefined) {
      throw new OrderNotFoundError(id);
    }
    return order;
  }

  feesByArea(): Record<Area, number> {
    const fees: Record<Area, number> = {
      Bole: 0,
      Yeka: 0,
      Kirkos: 0,
      Arada: 0,
    };

    for (const order of this.repository.all()) {
      fees[order.area] += order.total > 50_000 ? 0 : order.area === "Bole" ? 4_000 : 6_000;
    }

    return fees;
  }

  summarise<K extends keyof Order>(key: K): Order[K][] {
    return this.repository.all().map((order) => order[key]);
  }
}

export { DELIVERY_AREAS };
