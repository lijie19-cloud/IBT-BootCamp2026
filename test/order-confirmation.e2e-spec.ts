import { readdir, readFile } from 'node:fs/promises';
import { Test } from '@nestjs/testing';
import { INestApplication, ValidationPipe, VersioningType } from '@nestjs/common';
import request from 'supertest';
import { App } from 'supertest/types.js';
import { Logger } from 'nestjs-pino';
import { AppModule } from '../src/app.module.js';
import { AllExceptionsFilter } from '../src/common/filters/all-exceptions.filter.js';
import { AUTHZ_SEED_USERS } from '../src/auth/users.seed.js';

describe('order confirmation preview (e2e)', () => {
  let app: INestApplication<App>;

  beforeAll(async () => {
    const moduleFixture = await Test.createTestingModule({ imports: [AppModule] }).compile();
    app = moduleFixture.createNestApplication();
    app.useLogger(app.get(Logger));
    app.setGlobalPrefix('api');
    app.enableVersioning({ type: VersioningType.URI, defaultVersion: '1' });
    app.useGlobalPipes(new ValidationPipe({
      whitelist: true,
      transform: true,
      transformOptions: { enableImplicitConversion: false },
      forbidNonWhitelisted: true,
    }));
    app.useGlobalFilters(new AllExceptionsFilter());
    await app.init();
  });

  afterAll(async () => { await app.close(); });

  it('shows the unversioned result, then creates an order and saves its email preview', async () => {
    const customer = AUTHZ_SEED_USERS.find((user) => user.roles.includes('customer'))!;
    const login = await request(app.getHttpServer())
      .post('/api/v1/auth/login')
      .send({ email: customer.email, password: customer.password })
      .expect(200);
    const authorization = `Bearer ${login.body.accessToken}`;
    const payload = {
      restaurantId: 1,
      customerName: 'Selam',
      area: 'Bole',
      teleBirrNumber: '0912345678',
      lines: [{ dishId: 1, quantity: 2 }],
    };

    const unversioned = await request(app.getHttpServer())
      .post('/api/orders')
      .set('Authorization', authorization)
      .send(payload);
    console.log(`POST /api/orders -> HTTP ${unversioned.status}`);
    console.log(JSON.stringify(unversioned.body));
    expect(unversioned.status).toBe(404);

    const created = await request(app.getHttpServer())
      .post('/api/v1/orders')
      .set('Authorization', authorization)
      .send(payload)
      .expect(201);
    console.log(`POST /api/v1/orders -> HTTP ${created.status} Created`);
    console.log(JSON.stringify(created.body));

    await new Promise((resolve) => setTimeout(resolve, 50));
    const files = await readdir('./tmp/mail');
    const htmlFiles = files.filter((file) => file.endsWith('.html')).sort();
    const previewFile = htmlFiles.at(-1);
    expect(previewFile).toBeDefined();
    const html = await readFile(`./tmp/mail/${previewFile}`, 'utf8');
    console.log(`Email preview saved: ./tmp/mail/${previewFile}`);
    expect(html).toContain('Selam');
    expect(html).toContain('Yod Abyssinia');
    expect(html).toContain('Doro Wat');
    expect(html).toContain('900.00 ETB');
    expect(html.match(/<a\s/g)).toHaveLength(1);
  });
});
