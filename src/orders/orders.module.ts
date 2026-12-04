import { Module } from "@nestjs/common";
import { InMemoryOrderRepository } from "./order.repository";
import { OrderService } from "./order.service";
import { ORDER_REPOSITORY } from "./order.token";
import { OrdersController } from "./orders.controller";
import { seedOrders } from "./seed-orders";

@Module({
  controllers: [OrdersController],
  providers: [
    OrderService,
    { provide: ORDER_REPOSITORY, useValue: new InMemoryOrderRepository(seedOrders) },
  ],
})
export class OrdersModule {}
