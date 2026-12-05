import { Module } from '@nestjs/common';
import { RestaurantsModule } from '../restaurants/restaurants.module.js';
import { RESTAURANT_REPOSITORY, RestaurantRepository } from '../restaurants/restaurant.repository.js';
import { ORDER_REPOSITORY, OrderRepository } from './order.repository.js';
import { InMemoryOrderRepository } from './orders.repository.js';
import { OrdersController } from './orders.controller.js';
import { OrdersService } from './orders.service.js';

@Module({
  imports: [RestaurantsModule],
  controllers: [OrdersController],
  providers: [
    { provide: ORDER_REPOSITORY, useClass: InMemoryOrderRepository },
    {
      provide: OrdersService,
      useFactory: (orders: OrderRepository, restaurants: RestaurantRepository) => new OrdersService(orders, restaurants),
      inject: [ORDER_REPOSITORY, RESTAURANT_REPOSITORY],
    },
  ],
})
export class OrdersModule {}
