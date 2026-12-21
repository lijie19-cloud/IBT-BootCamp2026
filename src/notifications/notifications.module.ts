import { OrderStatusListener } from './order-status.listener.js';
import { Module } from '@nestjs/common';
import { AuthModule } from '../auth/auth.module.js';
import { RestaurantsModule } from '../restaurants/restaurants.module.js';
import { MailModule } from '../mail/mail.module.js';
import { NotificationsService } from './notifications.service.js';
import { BullModule } from '@nestjs/bullmq';
import { NOTIFICATIONS_QUEUE } from './notifications.service.js';
import { NotificationsProcessor } from './notifications.processor.js';

@Module({
  imports: [AuthModule, RestaurantsModule, MailModule, BullModule.registerQueue({ name: NOTIFICATIONS_QUEUE })],
  providers: [NotificationsService, NotificationsProcessor, OrderStatusListener],
  exports: [NotificationsService],
})
export class NotificationsModule {}
