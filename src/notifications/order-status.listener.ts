import { Injectable, Logger } from '@nestjs/common';
import { OnEvent } from '@nestjs/event-emitter';
import type { OrderStatusChangedEvent } from '../orders/order.events.js';
import { NotificationsService } from './notifications.service.js';

@Injectable()
export class OrderStatusListener {
  private readonly logger = new Logger(OrderStatusListener.name);
  constructor(private readonly notifications: NotificationsService) {}
  @OnEvent('order.status-changed', { async: true })
  async handle(event: OrderStatusChangedEvent): Promise<void> {
    await this.notifications.orderStatusChanged(event);
  }
}
