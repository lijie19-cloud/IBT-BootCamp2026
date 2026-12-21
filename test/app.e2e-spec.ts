import { Test, TestingModule } from '@nestjs/testing';
import { INestApplication } from '@nestjs/common';
import request from 'supertest';
import { App } from 'supertest/types.js';
import { readFileSync } from 'node:fs';
import { AppModule } from './../src/app.module.js';
import { ValidationPipe, VersioningType } from '@nestjs/common';
import { AllExceptionsFilter } from '../src/common/filters/all-exceptions.filter.js';
import { OrdersService } from '../src/orders/orders.service.js';
import { AUTHZ_SEED_USERS } from '../src/auth/users.seed.js';
import type { UserRole } from '../src/auth/user.types.js';

describe('AppController (e2e)', () => {
  let app: INestApplication<App>;
  const tokens: Record<string, string> = {};

  const client = (role = 'customer') => {
    const authorization = `Bearer ${tokens[role]}`;
    return {
      get: (path: string) => request(app.getHttpServer()).get(path).set('Authorization', authorization),
      post: (path: string) => request(app.getHttpServer()).post(path).set('Authorization', authorization),
      patch: (path: string) => request(app.getHttpServer()).patch(path).set('Authorization', authorization),
      delete: (path: string) => request(app.getHttpServer()).delete(path).set('Authorization', authorization),
    };
  };

  beforeEach(async () => {
    const moduleFixture: TestingModule = await Test.createTestingModule({
      imports: [AppModule],
    }).compile();

    app = moduleFixture.createNestApplication();
    app.setGlobalPrefix('api');
    app.enableVersioning({ type: VersioningType.URI, defaultVersion: '1' });
    app.useGlobalPipes(new ValidationPipe({
      whitelist: true,
      transform: true,
      transformOptions: { enableImplicitConversion: false },
      forbidNonWhitelisted: true,
      stopAtFirstError: false,
    }));
    app.useGlobalFilters(new AllExceptionsFilter());
    await app.init();

    for (const role of ['customer', 'staff', 'courier', 'restaurant']) {
      const fixture = AUTHZ_SEED_USERS.find((user) => user.roles.includes(role as UserRole))!;
      const login = await request(app.getHttpServer())
        .post('/api/v1/auth/login')
        .send({ email: fixture.email, password: fixture.password })
        .expect(200);
      tokens[role] = login.body.accessToken;
    }
  });

  it('serves the versioned restaurant collection and rejects the unversioned path', async () => {
    await request(app.getHttpServer()).get('/api/restaurants').expect(404);
    await request(app.getHttpServer()).get('/api/v1/restaurants').expect(200);
  });

  it('creates dishes with a Location header and projects selected collection fields', async () => {
    const created = await client('restaurant')
      .post('/api/v1/dishes')
      .send({ name: 'Test Dish', priceSantim: 25000, restaurantId: 1 })
      .expect(201);
    expect(created.headers.location).toBe(`/api/v1/dishes/${created.body.id}`);

    const full = await client().get('/api/v1/dishes').expect(200);
    const projected = await client().get('/api/v1/dishes?fields=id,name').expect(200);
    expect(Object.keys(projected.body.data[0])).toEqual(['id', 'name']);
    expect(Object.keys(projected.body.data[0]).length).toBeLessThan(Object.keys(full.body.data[0]).length);
  });

  it('sorts by totalSantim descending and accepts comma-separated filters', async () => {
    const descending = await client('staff')
      .get('/api/v1/orders?sort=-totalSantim')
      .expect(200);
    expect(descending.body.data[0].totalSantim).toBe(72000);

    const multiFilter = await client('staff')
      .get('/api/v1/orders?status=PENDING,READY&area=Bole,Piassa')
      .expect(200);
    expect(multiFilter.body.data.length).toBe(3);
  });

  it('returns 204 for repeated DELETE requests', async () => {
    await client('staff').delete('/api/v1/orders/14').expect(204).expect('');
    await client('staff').delete('/api/v1/orders/14').expect(204).expect('');
  });

  it('validates nested order lines and returns the same five-field error body', async () => {
    const response = await client()
      .post('/api/v1/orders')
      .set('x-request-id', 'nested-line-check')
      .send({
        restaurantId: 1,
        customerName: 'Abel',
        area: 'Bole',
        teleBirrNumber: '0912345678',
        lines: [{ quantity: 1 }],
      })
      .expect(400);

    expect(Object.keys(response.body).sort()).toEqual(['message', 'path', 'requestId', 'statusCode', 'timestamp']);
    expect(response.body.message).toContain('lines.0.dishId');
    expect(response.body.requestId).toBe('nested-line-check');
  });

  it('matches all twelve bad request fixtures to their expected status and message', async () => {
    const rows = readFileSync(new URL('../starter/expected.md', import.meta.url), 'utf8')
      .trim()
      .split(/\r?\n/)
      .map((line) => line.split('\t'));

    for (const [filename, expectedStatus, expectedMessage] of rows) {
      const body = JSON.parse(readFileSync(new URL(`../starter/bad-requests/${filename}`, import.meta.url), 'utf8'));
      const response = await client()
        .post('/api/v1/orders')
        .set('x-request-id', `fixture-${filename}`)
        .send(body)
        .expect(Number(expectedStatus));

      expect(response.body.message, filename).toBe(expectedMessage);
      expect(Object.keys(response.body).sort(), filename)
        .toEqual(['message', 'path', 'requestId', 'statusCode', 'timestamp']);
      expect(response.body.requestId, filename).toBe(`fixture-${filename}`);
      expect(JSON.stringify(response.body), filename).not.toMatch(/stack|TypeError/i);
    }
  });

  it('computes order totals from menu prices and rejects invalid state or menu relationships', async () => {
    const created = await client()
      .post('/api/v1/orders')
      .send({
        restaurantId: 1,
        customerName: 'Abel',
        area: 'Bole',
        teleBirrNumber: '+251912345678',
        lines: [{ dishId: 1, quantity: 2 }],
      })
      .expect(201);
    expect(created.body.totalSantim).toBe(90_000);
    expect(created.headers.location).toBe(`/api/v1/orders/${created.body.id}`);

    await client()
      .post('/api/v1/orders')
      .send({ restaurantId: 4, customerName: 'Abel', area: 'Megenagna', teleBirrNumber: '0912345678', lines: [{ dishId: 7, quantity: 1 }] })
      .expect(409);

    await client()
      .post('/api/v1/orders')
      .send({ restaurantId: 1, customerName: 'Abel', area: 'Bole', teleBirrNumber: '0912345678', lines: [{ dishId: 3, quantity: 1 }] })
      .expect(422);

    await client()
      .post('/api/v1/orders')
      .send({ restaurantId: 1, customerName: 'Abel', area: 'Bole', teleBirrNumber: '0912345678', lines: [{ dishId: 1, quantity: 1 }], totalSantim: 1 })
      .expect(400);
  });

  it('allows only service-defined order status transitions', async () => {
    await client('staff')
      .patch('/api/v1/orders/5')
      .send({ status: 'PENDING' })
      .expect(409);

    const transitioned = await client('staff')
      .patch('/api/v1/orders/1')
      .send({ status: 'CONFIRMED' })
      .expect(200);
    expect(transitioned.body.status).toBe('CONFIRMED');
  });

  it('rejects fractional santim amounts with a customer-facing message', async () => {
    const response = await client('restaurant')
      .post('/api/v1/dishes')
      .send({ name: 'Invalid Price Dish', priceSantim: 240.5, restaurantId: 1 })
      .expect(400);

    expect(response.body.message).toContain('priceSantim');
    expect(response.body.message).toContain('a whole amount from 1 to 10,000,000 santim');
  });

  it('returns a generic five-field 500 response for an unexpected error', async () => {
    const orders = app.get(OrdersService);
    vi.spyOn(orders, 'findOne').mockImplementation(() => {
      throw new TypeError('sensitive implementation detail');
    });

    const response = await client().get('/api/v1/orders/1').expect(500);
    expect(Object.keys(response.body).sort()).toEqual(['message', 'path', 'requestId', 'statusCode', 'timestamp']);
    expect(response.body.message).toBe('An unexpected error occurred. Please try again later.');
    expect(JSON.stringify(response.body)).not.toContain('TypeError');
    expect(JSON.stringify(response.body)).not.toContain('sensitive implementation detail');
  });

  afterEach(async () => {
    await app.close();
  });
});
