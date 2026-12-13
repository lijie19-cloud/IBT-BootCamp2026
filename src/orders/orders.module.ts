import { Module } from '@nestjs/common';
import { RestaurantsModule } from '../restaurants/restaurants.module.js';
import { RESTAURANT_REPOSITORY, RestaurantRepository } from '../restaurants/restaurant.repository.js';
import { DishesModule } from '../dishes/dishes.module.js';
import { DISH_REPOSITORY, DishRepository } from '../dishes/dish.repository.js';
import { ORDER_REPOSITORY, OrderRepository } from './order.repository.js';
import { InMemoryOrderRepository } from './orders.repository.js';
import { OrdersController } from './orders.controller.js';
import { OrdersService } from './orders.service.js';
import { PinoLogger } from 'nestjs-pino';
import { OrderPolicy } from './order.policy.js';
import { NotificationsModule } from '../notifications/notifications.module.js';
import { NotificationsService } from '../notifications/notifications.service.js';

@Module({
  imports: [RestaurantsModule, DishesModule, NotificationsModule],
  controllers: [OrdersController],
  providers: [
    OrderPolicy,
    { provide: ORDER_REPOSITORY, useClass: InMemoryOrderRepository },
    {
      provide: OrdersService,
      useFactory: (orders: OrderRepository, restaurants: RestaurantRepository, dishes: DishRepository, logger: PinoLogger, notifications: NotificationsService) =>
        new OrdersService(orders, restaurants, dishes, logger, notifications),
      inject: [ORDER_REPOSITORY, RESTAURANT_REPOSITORY, DISH_REPOSITORY, PinoLogger, NotificationsService],
    },
  ],
  exports: [OrdersService, OrderPolicy],
})
export class OrdersModule {}
