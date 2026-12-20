import { NotificationsService } from './notifications.service.js';
import { BrokenMailerService, maskEmail } from '../mail/mailer.service.js';
import type { Order } from '../orders/order.types.js';
import type { UserRepository } from '../auth/user.repository.js';
import type { RestaurantRepository } from '../restaurants/restaurant.repository.js';
import type { MailerService, SendMailInput } from '../mail/mailer.service.js';
import type { PinoLogger } from 'nestjs-pino';

const order: Order = {
  id: 42,
  restaurantId: 1,
  customerId: 'owner-1',
  courierId: null,
  customerName: 'Selam',
  area: 'Bole',
  status: 'PENDING',
  totalSantim: 90_000,
  lines: [{ dishId: 1, name: 'Doro Wat', quantity: 2, unitPriceSantim: 45_000 }],
};

function serviceWith(mailer: MailerService) {
  const queue = { add: vi.fn().mockResolvedValue({ id: 'order-confirmed-42' }) };
  const users = {
    findById: vi.fn().mockResolvedValue({ id: 'owner-1', email: 'selam@example.test' }),
  } as unknown as UserRepository;
  const restaurants = {
    byId: vi.fn().mockReturnValue({ id: 1, name: 'Yod Abyssinia', area: 'Bole', isOpen: true }),
  } as unknown as RestaurantRepository;
  const logger = { info: vi.fn(), error: vi.fn() };
  return {
    service: new NotificationsService(queue as never, mailer, users, restaurants, logger as unknown as PinoLogger),
    queue,
    logger,
  };
}

describe('NotificationsService', () => {
  it('sends one owner-addressed, readable HTML and text confirmation per order', async () => {
    const send = vi.fn<(input: SendMailInput) => Promise<void>>().mockResolvedValue();
    const { service } = serviceWith({ send });

    await service.deliverOrderConfirmation(order, 'order-confirmed:42');

    expect(send).toHaveBeenCalledTimes(1);
    const message = send.mock.calls[0]![0];
    expect(message.to).toBe('selam@example.test');
    expect(message.subject).toBe('Your Yod Abyssinia order is confirmed - 900.00 ETB');
    expect(message.idempotencyKey).toBe('order-confirmed:42');
    expect(message.html.match(/<a\s/g)).toHaveLength(1);
    for (const fact of ['Selam', 'Yod Abyssinia', 'Doro Wat', '2 ×', '900.00 ETB', 'Bole', '42', 'http://localhost:3000/api/v1/orders/42']) {
      expect(message.html).toContain(fact);
      expect(message.text).toContain(fact);
    }
  });

  it('propagates a mailer failure without exposing an email address', async () => {
    const { service } = serviceWith(new BrokenMailerService());

    await expect(service.deliverOrderConfirmation(order, 'order-confirmed:42')).rejects.toThrow('Mail provider unavailable');

    expect(maskEmail('selam@example.test')).toBe('sel***@example.test');
  });
});
