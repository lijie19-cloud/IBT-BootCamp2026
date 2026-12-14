import { Module } from '@nestjs/common';
import { APP_GUARD, APP_INTERCEPTOR } from '@nestjs/core';
import { loggerModule } from './common/logging/logger.config.js';

import { AppController } from './app.controller.js';
import { AppService } from './app.service.js';
import { RestaurantsModule } from './restaurants/restaurants.module.js';
import { DishesModule } from './dishes/dishes.module.js';
import { OrdersModule } from './orders/orders.module.js';
import { RolesGuard } from './common/guards/roles.guard.js';
import { OrderPolicyGuard } from './orders/order-policy.guard.js';
import { AuthModule } from './auth/auth.module.js';
import { JwtAuthGuard } from './auth/jwt-auth.guard.js';
import { LoggingInterceptor } from './common/interceptors/logging.interceptor.js';
import { TimeoutInterceptor } from './common/interceptors/timeout.interceptor.js';
import { ParseAreaPipe } from './common/pipes/parse-area.pipe.js';
import { ThrottlerModule } from '@nestjs/throttler';
import { SecurityThrottlerGuard } from './common/guards/security-throttler.guard.js';
import { UploadsModule } from './uploads/uploads.module.js';
import { EventEmitterModule } from '@nestjs/event-emitter';
import { SupportModule } from './support/support.module.js';
import { BullModule } from '@nestjs/bullmq';
import { ScheduleModule } from '@nestjs/schedule';
import { MaintenanceModule } from './maintenance/maintenance.module.js';
import { EventLoopLagService } from './common/logging/event-loop-lag.service.js';
import { BlockController } from './blocking/block.controller.js';
import { RedisConnectionModule } from './queue/redis.module.js';

@Module({
  imports: [
    loggerModule,
    EventEmitterModule.forRoot(),
    BullModule.forRoot({
      connection: { url: process.env.REDIS_URL ?? 'redis://127.0.0.1:6379' },
    }),
    ScheduleModule.forRoot(),
    RedisConnectionModule,
    AuthModule,
    RestaurantsModule,
    DishesModule,
    OrdersModule,
    UploadsModule,
    SupportModule,
    MaintenanceModule,
    ThrottlerModule.forRoot([{ name: 'default', limit: 300, ttl: 60_000 }]),
  ],
  controllers: [AppController, BlockController],
  providers: [
    AppService,
    EventLoopLagService,
    ParseAreaPipe,
    { provide: APP_GUARD, useClass: JwtAuthGuard },
    { provide: APP_GUARD, useClass: RolesGuard },
    { provide: APP_GUARD, useClass: OrderPolicyGuard },
    { provide: APP_GUARD, useClass: SecurityThrottlerGuard },
    { provide: APP_INTERCEPTOR, useClass: LoggingInterceptor },
    { provide: APP_INTERCEPTOR, useClass: TimeoutInterceptor },
  ],
})
export class AppModule {}
