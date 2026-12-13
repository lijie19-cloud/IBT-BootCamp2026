import { Module } from '@nestjs/common';
import { AuthModule } from '../auth/auth.module.js';
import { RestaurantsModule } from '../restaurants/restaurants.module.js';
import { MailModule } from '../mail/mail.module.js';
import { NotificationsService } from './notifications.service.js';

@Module({
  imports: [AuthModule, RestaurantsModule, MailModule],
  providers: [NotificationsService],
  exports: [NotificationsService],
})
export class NotificationsModule {}
