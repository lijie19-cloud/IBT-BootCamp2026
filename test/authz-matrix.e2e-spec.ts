import { INestApplication, VersioningType } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import request from 'supertest';
import { AppModule } from '../src/app.module.js';
import { AUTHZ_SEED_USERS } from '../src/auth/users.seed.js';

describe('45-cell authorization matrix', () => {
  let app: INestApplication;
  const tokens: Record<string, string> = {};
  const roles = ['anonymous', 'customer', 'staff', 'courier', 'restaurant'] as const;
  beforeAll(async () => {
    const module = await Test.createTestingModule({ imports: [AppModule] }).compile();
    app = module.createNestApplication();
    app.setGlobalPrefix('api');
    app.enableVersioning({ type: VersioningType.URI, defaultVersion: '1' });
    await app.init();
    for (const role of roles.slice(1)) {
      const user = AUTHZ_SEED_USERS.find(u => u.roles.includes(role as 'customer' | 'staff' | 'courier' | 'restaurant'))!;
      const res = await request(app.getHttpServer()).post('/api/v1/auth/login')
        .send({ email: user.email, password: user.password }).expect(200);
      tokens[role] = res.body.accessToken;
    }
  }, 60000);
  afterAll(async () => { await app?.close(); });
  // Expectations are ordered anonymous, customer, staff, courier, restaurant.
  const routes = [
    ['GET', '/restaurants', [200,200,200,200,200]],
    ['GET', '/auth/me', [401,200,200,200,200]],
    ['GET', '/dishes', [401,200,200,200,200]],
    ['GET', '/dishes/1', [401,200,200,200,200]],
    ['GET', '/restaurants/1/dishes', [200,200,200,200,200]],
    ['GET', '/orders', [401,200,200,403,403]],
    ['GET', '/orders/1', [401,200,200,403,403]],
    ['PATCH', '/dishes/1', [401,403,403,403,200]],
    ['PATCH', '/dishes/3', [401,403,403,403,404]],
  ] as const;
  for (const [method, path, expected] of routes) {
    roles.forEach((role, index) => {
      it(method + ' ' + path + ' as ' + role, async () => {
        const http = request(app.getHttpServer());
        const req = method === 'GET' ? http.get('/api/v1' + path) : http.patch('/api/v1' + path).send({ name: 'Matrix dish' });
        if (tokens[role]) req.set('Authorization', 'Bearer ' + tokens[role]);
        await req.expect(expected[index]);
      });
    });
  }
});
