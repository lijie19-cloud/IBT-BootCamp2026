import { Module } from '@nestjs/common';
import { RestaurantsModule } from '../restaurants/restaurants.module.js';
import {
  RESTAURANT_REPOSITORY,
  RestaurantRepository,
} from '../restaurants/restaurant.repository.js';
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
import { EventEmitter2 } from '@nestjs/event-emitter';
import { AuthModule } from '../auth/auth.module.js';
import { OrdersGateway } from './orders.gateway.js';
import { WsAuthService } from './ws-auth.js';

@Module({
  imports: [RestaurantsModule, DishesModule, NotificationsModule, AuthModule],
  controllers: [OrdersController],
  providers: [
    OrderPolicy,
    WsAuthService,
    OrdersGateway,
    { provide: ORDER_REPOSITORY, useClass: InMemoryOrderRepository },
    {
      provide: OrdersService,
      useFactory: (
        orders: OrderRepository,
        restaurants: RestaurantRepository,
        dishes: DishRepository,
        logger: PinoLogger,
        notifications: NotificationsService,
        events: EventEmitter2,
      ) =>
        new OrdersService(
          orders,
          restaurants,
          dishes,
          logger,
          notifications,
          events,
        ),
      inject: [
        ORDER_REPOSITORY,
        RESTAURANT_REPOSITORY,
        DISH_REPOSITORY,
        PinoLogger,
        NotificationsService,
        EventEmitter2,
      ],
    },
  ],
  exports: [OrdersService, OrderPolicy],
})
export class OrdersModule {}
