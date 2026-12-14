import {
  INestApplication,
  ValidationPipe,
  VersioningType,
} from '@nestjs/common';
import { Test } from '@nestjs/testing';
import request from 'supertest';
import type { AddressInfo } from 'node:net';
import { io, type Socket } from 'socket.io-client';
import { AppModule } from '../src/app.module.js';
import { AUTHZ_SEED_USERS } from '../src/auth/users.seed.js';

describe('OrdersGateway (e2e)', () => {
  let app: INestApplication;
  let baseUrl: string;
  let customerOneToken: string;
  let customerTwoToken: string;
  let staffToken: string;

  const connect = (token?: string): Socket =>
    io(`${baseUrl}/orders`, {
      ...(token ? { auth: { token } } : {}),
      transports: ['websocket'],
      reconnection: false,
      timeout: 3000,
    });

  const login = async (email: string, password: string): Promise<string> => {
    const response = await request(app.getHttpServer())
      .post('/api/v1/auth/login')
      .send({ email, password })
      .expect(200);
    return response.body.accessToken as string;
  };

  beforeAll(async () => {
    const module = await Test.createTestingModule({
      imports: [AppModule],
    }).compile();
    app = module.createNestApplication();
    app.setGlobalPrefix('api');
    app.enableVersioning({ type: VersioningType.URI, defaultVersion: '1' });
    app.useGlobalPipes(
      new ValidationPipe({
        whitelist: true,
        forbidNonWhitelisted: true,
        transform: true,
      }),
    );
    await app.listen(0);
    const address = app.getHttpServer().address() as AddressInfo;
    baseUrl = `http://127.0.0.1:${address.port}`;

    const one = AUTHZ_SEED_USERS.find(
      (user) => user.id === 'seed-customer-one',
    )!;
    const two = AUTHZ_SEED_USERS.find(
      (user) => user.id === 'seed-customer-two',
    )!;
    const staff = AUTHZ_SEED_USERS.find((user) =>
      user.roles.includes('staff'),
    )!;
    [customerOneToken, customerTwoToken, staffToken] = await Promise.all([
      login(one.email, one.password),
      login(two.email, two.password),
      login(staff.email, staff.password),
    ]);
  }, 30000);

  afterAll(async () => {
    await app?.close();
  });

  it('disconnects sockets without an access token', async () => {
    const socket = connect();
    try {
      const reason = await new Promise<string>((resolve, reject) => {
        const timer = setTimeout(
          () => reject(new Error('socket remained connected')),
          5000,
        );
        socket.once('disconnect', (value) => {
          clearTimeout(timer);
          resolve(value);
        });
      });
      expect(reason).toBe('io server disconnect');
    } finally {
      socket.close();
    }
  });

  it("gives the same generic response for another customer's order and a missing order", async () => {
    const socket = connect(customerTwoToken);
    try {
      await new Promise<void>((resolve, reject) => {
        socket.once('connect', resolve);
        socket.once('connect_error', reject);
      });
      const rejectedWatch = (orderId: number) =>
        new Promise<unknown>((resolve, reject) => {
          const timer = setTimeout(
            () => reject(new Error('watch did not respond')),
            3000,
          );
          socket.once('exception', (error) => {
            clearTimeout(timer);
            resolve(error);
          });
          socket.emit('watchOrder', { orderId });
        });
      const foreign = await rejectedWatch(1);
      const missing = await rejectedWatch(999999);
      expect(foreign).toEqual(missing);
      expect(JSON.stringify(foreign)).toContain('Order not found');
    } finally {
      socket.close();
    }
  });

  it("sends a PATCH status fact to the owning customer's order room", async () => {
    const socket = connect(customerOneToken);
    try {
      await new Promise<void>((resolve, reject) => {
        socket.once('connect', resolve);
        socket.once('connect_error', reject);
      });
      await new Promise<void>((resolve, reject) => {
        socket.emit(
          'watchOrder',
          { orderId: 1 },
          (result: { watching: number }) => {
            if (result?.watching === 1) resolve();
            else reject(new Error('order room was not joined'));
          },
        );
      });
      const update = new Promise<{ orderId: number; status: string }>(
        (resolve, reject) => {
          const timer = setTimeout(
            () => reject(new Error('status event not received')),
            3000,
          );
          socket.once('order.status-changed', (event) => {
            clearTimeout(timer);
            resolve(event);
          });
        },
      );
      await request(app.getHttpServer())
        .patch('/api/v1/orders/1')
        .set('Authorization', `Bearer ${staffToken}`)
        .send({ status: 'CONFIRMED' })
        .expect(200);
      await expect(update).resolves.toEqual({
        orderId: 1,
        status: 'CONFIRMED',
      });
    } finally {
      socket.close();
    }
  });
});
