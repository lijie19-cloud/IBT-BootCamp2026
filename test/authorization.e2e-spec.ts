import {
  INestApplication,
  ValidationPipe,
  VersioningType,
} from '@nestjs/common';
import { Test } from '@nestjs/testing';
import request from 'supertest';
import type { App } from 'supertest/types.js';
import { AppModule } from '../src/app.module.js';
import { AllExceptionsFilter } from '../src/common/filters/all-exceptions.filter.js';
import { AUTHZ_SEED_USERS } from '../src/auth/users.seed.js';
import type { UserRole } from '../src/auth/user.types.js';
import { OrdersService } from '../src/orders/orders.service.js';

describe('Slide 16 authorization rules (e2e)', () => {
  let app: INestApplication<App>;
  const tokens: Record<string, string> = {};

  const client = (role: string) => {
    const authorization = `Bearer ${tokens[role]}`;
    return {
      get: (path: string) =>
        request(app.getHttpServer())
          .get(path)
          .set('Authorization', authorization),
      post: (path: string) =>
        request(app.getHttpServer())
          .post(path)
          .set('Authorization', authorization),
      patch: (path: string) =>
        request(app.getHttpServer())
          .patch(path)
          .set('Authorization', authorization),
      delete: (path: string) =>
        request(app.getHttpServer())
          .delete(path)
          .set('Authorization', authorization),
    };
  };

  beforeEach(async () => {
    const moduleFixture = await Test.createTestingModule({
      imports: [AppModule],
    }).compile();
    app = moduleFixture.createNestApplication();
    app.setGlobalPrefix('api');
    app.enableVersioning({ type: VersioningType.URI, defaultVersion: '1' });
    app.useGlobalPipes(
      new ValidationPipe({
        whitelist: true,
        forbidNonWhitelisted: true,
        transform: true,
        transformOptions: { enableImplicitConversion: false },
        stopAtFirstError: false,
      }),
    );
    app.useGlobalFilters(new AllExceptionsFilter());
    await app.init();

    for (const role of ['customer', 'staff', 'courier', 'restaurant']) {
      const fixture = AUTHZ_SEED_USERS.find((user) =>
        user.roles.includes(role as UserRole),
      )!;
      const response = await request(app.getHttpServer())
        .post('/api/v1/auth/login')
        .send({ email: fixture.email, password: fixture.password })
        .expect(200);
      tokens[role] = response.body.accessToken;
    }
    const secondCustomer = AUTHZ_SEED_USERS.find(
      (user) => user.email === 'customer.two@example.test',
    )!;
    const secondLogin = await request(app.getHttpServer())
      .post('/api/v1/auth/login')
      .send({ email: secondCustomer.email, password: secondCustomer.password })
      .expect(200);
    tokens.customerTwo = secondLogin.body.accessToken;
  });

  it('returns 404 for a stranger order and 401 when the bearer token is missing', async () => {
    await request(app.getHttpServer()).get('/api/v1/orders/1').expect(401);
    const response = await client('customerTwo')
      .get('/api/v1/orders/1')
      .expect(404);
    expect(Object.keys(response.body).sort()).toEqual([
      'message',
      'path',
      'requestId',
      'statusCode',
      'timestamp',
    ]);
  });

  it('filters the orders collection for each customer and lets staff read all orders', async () => {
    const customerOne = await client('customer')
      .get('/api/v1/orders')
      .expect(200);
    const customerTwo = await client('customerTwo')
      .get('/api/v1/orders')
      .expect(200);
    const staff = await client('staff').get('/api/v1/orders').expect(200);

    expect(customerOne.body.total).toBe(7);
    expect(customerTwo.body.total).toBe(7);
    expect(staff.body.total).toBe(14);
    expect(
      customerOne.body.data.every(
        (order: { customerId: string }) =>
          order.customerId === 'seed-customer-one',
      ),
    ).toBe(true);
    expect(
      customerTwo.body.data.every(
        (order: { customerId: string }) =>
          order.customerId === 'seed-customer-two',
      ),
    ).toBe(true);
  });

  it('loads a member order once and returns the order stashed by the policy guard', async () => {
    const orders = app.get(OrdersService);
    const findOne = vi.spyOn(orders, 'findOne');
    const response = await client('customer')
      .get('/api/v1/orders/1')
      .expect(200);
    expect(response.body.id).toBe(1);
    expect(findOne).toHaveBeenCalledTimes(1);
  });

  it('allows a customer to cancel only their own pending order', async () => {
    await client('customer')
      .patch('/api/v1/orders/1')
      .send({ status: 'CANCELLED' })
      .expect(200);
    await client('customer')
      .patch('/api/v1/orders/6')
      .send({ status: 'CANCELLED' })
      .expect(404);
    await client('customerTwo')
      .patch('/api/v1/orders/2')
      .send({ status: 'CANCELLED' })
      .expect(409);
  });

  it('lets a courier deliver an assigned order only from ON_THE_WAY', async () => {
    const delivered = await client('courier')
      .patch('/api/v1/orders/3')
      .send({ status: 'DELIVERED' })
      .expect(200);
    expect(delivered.body.status).toBe('DELIVERED');
    await client('courier')
      .patch('/api/v1/orders/1')
      .send({ status: 'DELIVERED' })
      .expect(404);
    await client('courier')
      .patch('/api/v1/orders/4')
      .send({ status: 'DELIVERED' })
      .expect(409);
  });

  it('limits dish edits to the authenticated restaurant menu', async () => {
    const updated = await client('restaurant')
      .patch('/api/v1/dishes/1')
      .send({ name: 'Updated Yod Dish' })
      .expect(200);
    expect(updated.body.name).toBe('Updated Yod Dish');
    await client('restaurant')
      .patch('/api/v1/dishes/3')
      .send({ name: 'Wrong Menu Dish' })
      .expect(404);
    await client('staff')
      .patch('/api/v1/dishes/1')
      .send({ name: 'Staff Dish Edit' })
      .expect(403);
  });

  it('matches all 24 role/rule calls in rules.md', async () => {
    let calls = 0;
    const probe = async (
      role: string,
      method: 'get' | 'patch',
      path: string,
      status: number,
      body?: object,
      total?: number,
    ) => {
      const api = client(role);
      const response =
        method === 'get'
          ? await api.get(path)
          : await api.patch(path).send(body);
      expect(response.status, `${role} ${method.toUpperCase()} ${path}`).toBe(
        status,
      );
      if (total !== undefined) expect(response.body.total).toBe(total);
      calls += 1;
    };

    for (const [role, status, total] of [
      ['customer', 200, 7],
      ['staff', 200, 14],
      ['courier', 403, undefined],
      ['restaurant', 403, undefined],
    ] as const)
      await probe(role, 'get', '/api/v1/orders', status, undefined, total);

    for (const [role, status] of [
      ['customer', 200],
      ['staff', 200],
      ['courier', 403],
      ['restaurant', 403],
    ] as const) {
      await probe(role, 'get', '/api/v1/orders/1', status);
    }

    for (const [role, path, status] of [
      ['customer', '/api/v1/orders/1', 200],
      ['staff', '/api/v1/orders/11', 200],
      ['courier', '/api/v1/orders/3', 404],
      ['restaurant', '/api/v1/orders/1', 403],
    ] as const)
      await probe(role, 'patch', path, status, { status: 'CANCELLED' });

    for (const [role, path, status] of [
      ['customer', '/api/v1/orders/1', 404],
      ['staff', '/api/v1/orders/8', 200],
      ['courier', '/api/v1/orders/3', 200],
      ['restaurant', '/api/v1/orders/1', 403],
    ] as const)
      await probe(role, 'patch', path, status, { status: 'DELIVERED' });

    for (const [role, path, status, nextStatus] of [
      ['customer', '/api/v1/orders/9', 404, 'DELIVERED'],
      ['staff', '/api/v1/orders/12', 200, 'PREPARING'],
      ['courier', '/api/v1/orders/4', 409, 'DELIVERED'],
      ['restaurant', '/api/v1/orders/1', 403, 'DELIVERED'],
    ] as const)
      await probe(role, 'patch', path, status, { status: nextStatus });

    for (const [role, status] of [
      ['customer', 403],
      ['staff', 403],
      ['courier', 403],
      ['restaurant', 200],
    ] as const) {
      await probe(role, 'patch', '/api/v1/dishes/1', status, {
        name: 'Matrix dish edit',
      });
    }

    expect(calls).toBe(24);
  });

  afterEach(async () => {
    await app.close();
  });
});
