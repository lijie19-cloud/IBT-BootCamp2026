import type { OrderStatusChangedEvent } from '../orders/order.events.js';
import { Inject, Injectable } from '@nestjs/common';
import { InjectQueue } from '@nestjs/bullmq';
import { Queue } from 'bullmq';
import { readFile } from 'node:fs/promises';
import { PinoLogger } from 'nestjs-pino';
import { formatEtb } from '../common/format-etb.js';
import { MAILER } from '../mail/mailer.service.js';
import type { MailerService, SendMailInput } from '../mail/mailer.service.js';
import { RESTAURANT_REPOSITORY } from '../restaurants/restaurant.repository.js';
import type { RestaurantRepository } from '../restaurants/restaurant.repository.js';
import { USER_REPOSITORY } from '../auth/user.repository.js';
import type { UserRepository } from '../auth/user.repository.js';
import type { Order } from '../orders/order.types.js';
import { appConfig } from '../config/configuration.js';
import { requestContext } from '../common/middleware/request-id.middleware.js';
import { randomUUID } from 'node:crypto';

export const NOTIFICATIONS_QUEUE = 'notifications';
const orderInstance = randomUUID();
const htmlTemplateUrl = new URL('./templates/order-confirmed.html', import.meta.url);
const textTemplateUrl = new URL('./templates/order-confirmed.txt', import.meta.url);

function escapeHtml(value: string): string {
  return value.replace(/[&<>"']/g, (character) => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;',
  })[character]!);
}

function render(template: string, values: Record<string, string>): string {
  return template.replace(/\{\{(\w+)\}\}/g, (_match, key: string) => values[key] ?? '');
}

@Injectable()
export class NotificationsService {
  constructor(
    @InjectQueue(NOTIFICATIONS_QUEUE) private readonly queue: Queue,
    @Inject(MAILER) private readonly mailer: MailerService,
    @Inject(USER_REPOSITORY) private readonly users: UserRepository,
    @Inject(RESTAURANT_REPOSITORY) private readonly restaurants: RestaurantRepository,
    private readonly logger: PinoLogger,
  ) {}

  async orderStatusChanged(event: OrderStatusChangedEvent): Promise<void> {
    await this.queue.add('order-status-changed', event, {
      attempts: 5, backoff: { type: 'exponential', delay: 1000 },
    });
  }

  async orderPlaced(order: Order): Promise<void> {
    const requestId = requestContext.getStore()?.requestId;
    await this.queue.add('order-confirmation', { order, requestId }, {
      jobId: `order-confirmed-${orderInstance}-${order.id}`,
      attempts: 5,
      backoff: { type: 'exponential', delay: 1_000 },
      removeOnComplete: false,
      removeOnFail: false,
    });
    this.logger.info({ requestId, orderId: order.id }, 'Order confirmation queued');
  }

  async deliverOrderConfirmation(order: Order, idempotencyKey: string, requestId?: string): Promise<void> {
    const [owner, restaurant, htmlTemplate, textTemplate] = await Promise.all([
      this.users.findById(order.customerId),
      Promise.resolve(this.restaurants.byId(order.restaurantId)),
      readFile(htmlTemplateUrl, 'utf8'),
      readFile(textTemplateUrl, 'utf8'),
    ]);
    if (!owner || !restaurant) throw new Error('Order owner or restaurant is unavailable');

    const lines = order.lines ?? [];
    const htmlLines = lines.map((line) =>
      `<tr><td style="padding:8px 0">${line.quantity} × ${escapeHtml(line.name)}</td>` +
      `<td align="right" style="padding:8px 0">${formatEtb(line.unitPriceSantim * line.quantity)}</td></tr>`,
    ).join('');
    const textLines = lines.map((line) =>
      `${line.quantity} × ${line.name} — ${formatEtb(line.unitPriceSantim * line.quantity)}`,
    ).join('\n');
    const appUrl = appConfig.appUrl.replace(/\/$/, '');
    const orderUrl = `${appUrl}/api/v1/orders/${order.id}`;
    const safeValues = {
      customerName: escapeHtml(order.customerName), restaurantName: escapeHtml(restaurant.name),
      orderLines: htmlLines, total: formatEtb(order.totalSantim), area: escapeHtml(order.area),
      orderId: String(order.id), orderUrl: escapeHtml(orderUrl),
    };
    const message: SendMailInput = {
      to: owner.email,
      subject: `Your ${restaurant.name} order is confirmed - ${formatEtb(order.totalSantim)}`,
      html: render(htmlTemplate, safeValues),
      text: render(textTemplate, { ...safeValues, orderLines: textLines }),
      idempotencyKey,
    };
    await this.mailer.send(message);
    this.logger.info({ orderId: order.id, requestId }, 'Order confirmation sent');
  }
}
