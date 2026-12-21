import { INestApplication, VersioningType } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import { getQueueToken } from '@nestjs/bullmq';
import { EventEmitter2 } from '@nestjs/event-emitter';
import type { Queue } from 'bullmq';
import request from 'supertest';
import { AppModule } from '../src/app.module.js';

describe('Day 73 security and events', () => {
  let app: INestApplication;
  let restaurant: string;
  let staff: string;
  beforeAll(async () => {
    const module = await Test.createTestingModule({ imports: [AppModule] }).compile();
    app = module.createNestApplication();
    app.setGlobalPrefix('api');
    app.enableVersioning({ type: VersioningType.URI, defaultVersion: '1' });
    await app.init();
    async function login(email: string, password: string) {
      const response = await request(app.getHttpServer()).post('/api/v1/auth/login')
        .send({ email, password }).expect(200);
      return response.body.accessToken as string;
    }
    restaurant = await login('restaurant@example.test', 'Restaurant-D62-Test!');
    staff = await login('staff@example.test', 'Staff-D62-Test!');
  }, 60000);
  afterAll(async () => { await app?.close(); });
  it('11 rejects a restaurant editing a foreign dish', async () => {
    await request(app.getHttpServer()).patch('/api/v1/dishes/3')
      .set('Authorization', 'Bearer ' + restaurant).send({ name: 'Foreign' }).expect(404);
  });
  it('12 rejects ownership reassignment in a dish patch', async () => {
    await request(app.getHttpServer()).patch('/api/v1/dishes/1')
      .set('Authorization', 'Bearer ' + restaurant)
      .send({ name: 'Changed', restaurantId: 2 }).expect(400);
  });
  it('13 rejects a foreign dish image before processing a file', async () => {
    await request(app.getHttpServer()).post('/api/v1/dishes/3/image')
      .set('Authorization', 'Bearer ' + restaurant).expect(404);
  });
  it('publishes one status fact and enqueues it for the listener', async () => {
    const events = app.get(EventEmitter2);
    const queue = app.get<Queue>(getQueueToken('notifications'));
    const add = vi.spyOn(queue, 'add');
    const facts: unknown[] = [];
    const capture = (event: unknown) => facts.push(event);
    events.on('order.status-changed', capture);
    try {
      await request(app.getHttpServer()).patch('/api/v1/orders/1')
        .set('Authorization', 'Bearer ' + staff).send({ status: 'CONFIRMED' }).expect(200);
      await vi.waitFor(() => expect(add).toHaveBeenCalledWith(
        'order-status-changed', expect.objectContaining({ orderId: 1, status: 'CONFIRMED', restaurantId: 1 }),
        expect.any(Object),
      ));
      expect(facts).toHaveLength(1);
    } finally {
      events.off('order.status-changed', capture);
      add.mockRestore();
    }
  });
});
