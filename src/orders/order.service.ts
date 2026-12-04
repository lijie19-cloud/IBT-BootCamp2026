import { OrderNotFoundError } from "./order.errors";
import { Inject, Injectable } from "@nestjs/common";
import type { OrderRepository } from "./order.repository";
import { ORDER_REPOSITORY } from "./order.token";
import type { Area, Order } from "./order.types";

@Injectable()
export class OrderService {
  constructor(@Inject(ORDER_REPOSITORY) private readonly repository: OrderRepository) {}

  find(id: number): Order {
    const order = this.repository.byId(id);
    if (order === undefined) {
      throw new OrderNotFoundError(id);
    }
    return order;
  }

  all(): Order[] {
    return this.repository.all();
  }

  create(order: Omit<Order, "id" | "status" | "dishes">): Order {
    return this.repository.create(order);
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
