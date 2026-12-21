import { Test } from '@nestjs/testing';
import { ValidationPipe, VersioningType } from '@nestjs/common';
import type { INestApplication } from '@nestjs/common';
import request from 'supertest';
import { readFileSync } from 'node:fs';
import { JwtService } from '@nestjs/jwt';
import { ACCESS_TOKEN_SECRET } from '../src/auth/token-secrets.js';
import { AppModule } from '../src/app.module.js';
import { AllExceptionsFilter } from '../src/common/filters/all-exceptions.filter.js';
import { configureSwagger } from '../src/common/swagger.js';
import { configureSecurityMiddleware } from '../src/common/security-middleware.js';

describe('API security controls', () => {
  let app: INestApplication;
  let previousCorsOrigins: string | undefined;

  beforeEach(async () => {
    previousCorsOrigins = process.env.CORS_ORIGINS;
    process.env.CORS_ORIGINS = 'https://trusted.example';
    const moduleRef = await Test.createTestingModule({ imports: [AppModule] }).compile();
    app = moduleRef.createNestApplication({ bodyParser: false });
    app.useLogger(false);
    configureSecurityMiddleware(app, ['https://trusted.example']);
    app.setGlobalPrefix('api');
    app.enableVersioning({ type: VersioningType.URI, defaultVersion: '1' });
    app.useGlobalPipes(new ValidationPipe({
      whitelist: true,
      forbidNonWhitelisted: true,
      transform: true,
      transformOptions: { enableImplicitConversion: false },
    }));
    app.useGlobalFilters(new AllExceptionsFilter());
    configureSwagger(app, 'test');
    await app.init();
  });

  afterEach(async () => {
    await app.close();
    if (previousCorsOrigins === undefined) delete process.env.CORS_ORIGINS;
    else process.env.CORS_ORIGINS = previousCorsOrigins;
  });

  it('sets Helmet headers, hides X-Powered-By, and rejects a hostile CORS origin', async () => {
    const health = await request(app.getHttpServer()).get('/api/v1/health').expect(200);
    expect(health.headers['strict-transport-security']).toBeTruthy();
    expect(health.headers['x-powered-by']).toBeUndefined();

    const preflight = await request(app.getHttpServer())
      .options('/api/v1/restaurants')
      .set('Origin', 'https://evil.example')
      .set('Access-Control-Request-Method', 'GET')
      .expect(404);
    expect(preflight.headers['access-control-allow-origin']).toBeUndefined();
    const trustedPreflight = await request(app.getHttpServer())
      .options('/api/v1/restaurants')
      .set('Origin', 'https://trusted.example')
      .set('Access-Control-Request-Method', 'GET')
      .expect(204);
    expect(trustedPreflight.headers['access-control-allow-origin']).toBe('https://trusted.example');
    expect(trustedPreflight.headers['access-control-allow-credentials']).toBe('true');
    expect(trustedPreflight.headers['access-control-allow-methods']).toContain('GET');
  });

  it('rejects a registration body that tries to assign a role', async () => {
    const attackBody = JSON.parse(
      readFileSync(new URL('../starter/bad-bodies/mass-assignment.json', import.meta.url), 'utf8'),
    );
    const response = await request(app.getHttpServer())
      .post('/api/v1/auth/register')
      .send(attackBody)
      .expect(400);
    expect(response.body.statusCode).toBe(400);
    expect(response.body.requestId).toBeTruthy();
  });

  it('rejects operator-shaped credentials instead of treating them as a query', async () => {
    const attackBody = JSON.parse(
      readFileSync(new URL('../starter/bad-bodies/nosql-login.json', import.meta.url), 'utf8'),
    );
    const response = await request(app.getHttpServer())
      .post('/api/v1/auth/login')
      .send(attackBody)
      .expect(400);
    expect(response.body.statusCode).toBe(400);
    expect(JSON.stringify(response.body)).not.toMatch(/stack|TypeError/i);
  });

  it('limits the sixth failed login and returns Retry-After plus the standard error shape', async () => {
    for (let attempt = 1; attempt <= 5; attempt++) {
      await request(app.getHttpServer())
        .post('/api/v1/auth/login')
        .send({ email: 'nobody@example.test', password: 'wrong-password' })
        .expect(401);
    }
    const response = await request(app.getHttpServer())
      .post('/api/v1/auth/login')
      .set('x-request-id', 'sixth-login-attempt')
      .send({ email: 'nobody@example.test', password: 'wrong-password' })
      .expect(429);
    expect(Number(response.headers['retry-after'])).toBeGreaterThan(0);
    expect(response.body.requestId).toBe('sixth-login-attempt');
    expect(Object.keys(response.body).sort()).toEqual(['message', 'path', 'requestId', 'statusCode', 'timestamp']);
  });

  it('rejects oversized JSON with a 413 in the standard error shape', async () => {
    const requestId = 'oversized-body';
    const response = await request(app.getHttpServer())
      .post('/api/v1/auth/register')
      .set('x-request-id', requestId)
      .set('content-type', 'application/json')
      .send(JSON.stringify('x'.repeat(5 * 1024 * 1024)))
      .expect(413);
    expect(response.body.statusCode).toBe(413);
    expect(response.body.requestId).toBe(requestId);
    expect(response.body.message).not.toMatch(/stack|entity\.too.large/i);
  });

  it('rejects an expired signed access token', async () => {
    const jwt = app.get(JwtService);
    const token = await jwt.signAsync(
      { sub: 'seed-customer-one', email: 'customer.one@example.test', roles: ['customer'] },
      { secret: ACCESS_TOKEN_SECRET, algorithm: 'HS256', expiresIn: '-1s' },
    );
    await request(app.getHttpServer())
      .get('/api/v1/auth/me')
      .set('Authorization', `Bearer ${token}`)
      .expect(401);
  });

  it('forbids a customer from deleting an order', async () => {
    const login = await request(app.getHttpServer())
      .post('/api/v1/auth/login')
      .send({ email: 'customer.one@example.test', password: 'CustomerOne-D62-Test!' })
      .expect(200);
    await request(app.getHttpServer())
      .delete('/api/v1/orders/1')
      .set('Authorization', `Bearer ${login.body.accessToken}`)
      .expect(403);
  });

  it('does not register Swagger routes in production mode', async () => {
    const productionModule = await Test.createTestingModule({ imports: [AppModule] }).compile();
    const productionApp = productionModule.createNestApplication({ bodyParser: false });
    configureSwagger(productionApp, 'production');
    await productionApp.init();
    try {
      await request(productionApp.getHttpServer()).get('/docs').expect(404);
    } finally {
      await productionApp.close();
    }
  });

  it('allows 400 public restaurant reads and skips throttling for health checks', async () => {
    for (let attempt = 0; attempt < 400; attempt++) {
      await request(app.getHttpServer()).get('/api/v1/restaurants').expect(200);
    }
    for (let attempt = 0; attempt < 305; attempt++) {
      await request(app.getHttpServer()).get('/api/v1/health').expect(200);
    }
  }, 30_000);

  it('enforces the 300-per-minute default on an ordinary API route', async () => {
    const login = await request(app.getHttpServer())
      .post('/api/v1/auth/login')
      .send({ email: 'customer.one@example.test', password: 'CustomerOne-D62-Test!' })
      .expect(200);
    for (let attempt = 0; attempt < 300; attempt++) {
      await request(app.getHttpServer())
        .get('/api/v1/dishes')
        .set('Authorization', `Bearer ${login.body.accessToken}`)
        .expect(200);
    }
    const blocked = await request(app.getHttpServer())
      .get('/api/v1/dishes')
      .set('Authorization', `Bearer ${login.body.accessToken}`)
      .expect(429);
    expect(Number(blocked.headers['retry-after'])).toBeGreaterThan(0);
    expect(blocked.body.statusCode).toBe(429);
  }, 30_000);
});
