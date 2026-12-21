import { INestApplication, VersioningType } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import request from 'supertest';
import { io, type Socket } from 'socket.io-client';
import { AppModule } from '../src/app.module.js';
import { AUTHZ_SEED_USERS } from '../src/auth/users.seed.js';
import type { AddressInfo } from 'node:net';

describe('Restaurant room isolation', () => {
  let app: INestApplication;
  let url: string;
  let firstToken: string;
  let secondToken: string;
  const sockets: Socket[] = [];
  async function connect(token: string): Promise<Socket> {
    const socket = io(url + '/orders', { auth: { token }, transports: ['websocket'], reconnection: false });
    sockets.push(socket);
    await new Promise<void>((resolve, reject) => {
      socket.once('connect', resolve);
      socket.once('connect_error', reject);
    });
    return socket;
  }
  beforeAll(async () => {
    const module = await Test.createTestingModule({ imports: [AppModule] }).compile();
    app = module.createNestApplication();
    app.setGlobalPrefix('api');
    app.enableVersioning({ type: VersioningType.URI, defaultVersion: '1' });
    await app.listen(0);
    url = 'http://127.0.0.1:' + (app.getHttpServer().address() as AddressInfo).port;
    async function login(id: string): Promise<string> {
      const user = AUTHZ_SEED_USERS.find(u => u.id === id)!;
      const res = await request(app.getHttpServer()).post('/api/v1/auth/login')
        .send({ email: user.email, password: user.password }).expect(200);
      return res.body.accessToken;
    }
    firstToken = await login('seed-restaurant');
    secondToken = await login('seed-restaurant-two');
  }, 60000);
  afterAll(async () => {
    sockets.forEach(s => s.close());
    await app?.close();
  }, 60000);
  it('rejects cross-restaurant edits and sends updates only to the owning room', async () => {
    const first = await connect(firstToken);
    const second = await connect(secondToken);
    const foreignEvents: unknown[] = [];
    second.on('dish.updated', event => foreignEvents.push(event));
    const received = new Promise<unknown>((resolve, reject) => {
      const timer = setTimeout(() => reject(new Error('Dish update missing')), 5000);
      first.once('dish.updated', event => { clearTimeout(timer); resolve(event); });
    });
    await request(app.getHttpServer()).patch('/api/v1/dishes/3')
      .set('Authorization', 'Bearer ' + firstToken).send({ name: 'Forbidden edit' }).expect(404);
    await request(app.getHttpServer()).patch('/api/v1/dishes/1')
      .set('Authorization', 'Bearer ' + firstToken).send({ name: 'Room update' }).expect(200);
    await expect(received).resolves.toMatchObject({ dishId: 1, restaurantId: 1, name: 'Room update' });
    await new Promise(resolve => setTimeout(resolve, 250));
    expect(foreignEvents).toEqual([]);
  });
});
