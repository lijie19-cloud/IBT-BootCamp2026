import { Test } from '@nestjs/testing';
import { INestApplication, ValidationPipe, VersioningType } from '@nestjs/common';
import request from 'supertest';
import { App } from 'supertest/types.js';
import { AppModule } from '../src/app.module.js';
import { MAILER, BrokenMailerService } from '../src/mail/mailer.service.js';
import { AllExceptionsFilter } from '../src/common/filters/all-exceptions.filter.js';
import { AUTHZ_SEED_USERS } from '../src/auth/users.seed.js';

describe('order confirmation outage (e2e)', () => {
  let app: INestApplication<App>;
  let token: string;

  beforeAll(async () => {
    const moduleFixture = await Test.createTestingModule({ imports: [AppModule] })
      .overrideProvider(MAILER)
      .useClass(BrokenMailerService)
      .compile();
    app = moduleFixture.createNestApplication();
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

    const customer = AUTHZ_SEED_USERS.find((user) => user.roles.includes('customer'))!;
    const login = await request(app.getHttpServer())
      .post('/api/v1/auth/login')
      .send({ email: customer.email, password: customer.password })
      .expect(200);
    token = login.body.accessToken;
  });

  afterAll(async () => { await app.close(); });

  it('returns 201 even when the mail provider rejects the confirmation', async () => {
    const response = await request(app.getHttpServer())
      .post('/api/v1/orders')
      .set('Authorization', `Bearer ${token}`)
      .send({
        restaurantId: 1,
        customerName: 'Selam',
        area: 'Bole',
        teleBirrNumber: '0912345678',
        lines: [{ dishId: 1, quantity: 2 }],
      })
      .expect(201);

    expect(response.body.totalSantim).toBe(90_000);
    await new Promise((resolve) => setTimeout(resolve, 10));
  });
});
