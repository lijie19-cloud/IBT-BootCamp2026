import { Inject, Injectable } from '@nestjs/common';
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

const htmlTemplateUrl = new URL('./templates/order-confirmed.html', import.meta.url);
const textTemplateUrl = new URL('./templates/order-confirmed.txt', import.meta.url);

function escapeHtml(value: string): string {
  return value.replace(/[&<>"']/g, (character) => ({
    '&': '&amp;',
    '<': '&lt;',
    '>': '&gt;',
    '"': '&quot;',
    "'": '&#39;',
  })[character]!);
}

function render(template: string, values: Record<string, string>): string {
  return template.replace(/\{\{(\w+)\}\}/g, (_match, key: string) => values[key] ?? '');
}

@Injectable()
export class NotificationsService {
  private readonly sent = new Set<string>();
  private readonly inFlight = new Map<string, Promise<void>>();

  constructor(
    @Inject(MAILER) private readonly mailer: MailerService,
    @Inject(USER_REPOSITORY) private readonly users: UserRepository,
    @Inject(RESTAURANT_REPOSITORY) private readonly restaurants: RestaurantRepository,
    private readonly logger: PinoLogger,
  ) {}

  orderPlaced(order: Order): Promise<void> {
    const idempotencyKey = `order-confirmed:${order.id}`;
    if (this.sent.has(idempotencyKey)) return Promise.resolve();
    const pending = this.inFlight.get(idempotencyKey);
    if (pending) return pending;

    const delivery = this.sendOrderConfirmation(order, idempotencyKey)
      .then(() => { this.sent.add(idempotencyKey); })
      .catch((error: unknown) => {
        const errorName = error instanceof Error ? error.name : 'UnknownError';
        this.logger.error({ orderId: order.id, errorName }, 'Order confirmation could not be sent');
      })
      .finally(() => { this.inFlight.delete(idempotencyKey); });
    this.inFlight.set(idempotencyKey, delivery);
    return delivery;
  }

  private async sendOrderConfirmation(order: Order, idempotencyKey: string): Promise<void> {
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
      `<td align="right" style="padding:8px 0">${formatEtb(line.priceSantim * line.quantity)}</td></tr>`,
    ).join('');
    const textLines = lines.map((line) =>
      `${line.quantity} × ${line.name} — ${formatEtb(line.priceSantim * line.quantity)}`,
    ).join('\n');
    const appUrl = (process.env.APP_URL || 'http://localhost:3000').replace(/\/$/, '');
    const orderUrl = `${appUrl}/api/v1/orders/${order.id}`;
    const safeValues = {
      customerName: escapeHtml(order.customerName),
      restaurantName: escapeHtml(restaurant.name),
      orderLines: htmlLines,
      total: formatEtb(order.totalSantim),
      area: escapeHtml(order.area),
      orderId: String(order.id),
      orderUrl: escapeHtml(orderUrl),
    };
    const subject = `Your ${restaurant.name} order is confirmed - ${formatEtb(order.totalSantim)}`;
    const message: SendMailInput = {
      to: owner.email,
      subject,
      html: render(htmlTemplate, safeValues),
      text: render(textTemplate, { ...safeValues, orderLines: textLines }),
      idempotencyKey,
    };
    await this.mailer.send(message);
    this.logger.info({ orderId: order.id, ownerId: owner.id }, 'Order confirmation sent');
  }
}
