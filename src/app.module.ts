import { MiddlewareConsumer, Module, NestModule } from '@nestjs/common';
import { APP_GUARD, APP_INTERCEPTOR } from '@nestjs/core';
import { loggerModule } from './common/logging/logger.config.js';

import { AppController } from './app.controller.js';
import { AppService } from './app.service.js';
import { RestaurantsModule } from './restaurants/restaurants.module.js';
import { DishesModule } from './dishes/dishes.module.js';
import { OrdersModule } from './orders/orders.module.js';
import { RequestIdMiddleware } from './common/middleware/request-id.middleware.js';
import { RolesGuard } from './common/guards/roles.guard.js';
import { OrderPolicyGuard } from './orders/order-policy.guard.js';
import { AuthModule } from './auth/auth.module.js';
import { JwtAuthGuard } from './auth/jwt-auth.guard.js';
import { LoggingInterceptor } from './common/interceptors/logging.interceptor.js';
import { TimeoutInterceptor } from './common/interceptors/timeout.interceptor.js';
import { ParseAreaPipe } from './common/pipes/parse-area.pipe.js';

@Module({
  imports: [loggerModule, AuthModule, RestaurantsModule, DishesModule, OrdersModule],
  controllers: [AppController],
  providers: [
    AppService,
    ParseAreaPipe,
    { provide: APP_GUARD, useClass: JwtAuthGuard },
    { provide: APP_GUARD, useClass: RolesGuard },
    { provide: APP_GUARD, useClass: OrderPolicyGuard },
    { provide: APP_INTERCEPTOR, useClass: LoggingInterceptor },
    { provide: APP_INTERCEPTOR, useClass: TimeoutInterceptor },
  ],
})
export class AppModule implements NestModule {
  configure(consumer: MiddlewareConsumer): void {
    consumer.apply(RequestIdMiddleware).forRoutes('*');
  }
}
