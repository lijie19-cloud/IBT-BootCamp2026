import { Test, TestingModule } from '@nestjs/testing';
import { INestApplication } from '@nestjs/common';
import request from 'supertest';
import { App } from 'supertest/types.js';
import { AppModule } from './../src/app.module.js';
import { ValidationPipe, VersioningType } from '@nestjs/common';

describe('AppController (e2e)', () => {
  let app: INestApplication<App>;

  beforeEach(async () => {
    const moduleFixture: TestingModule = await Test.createTestingModule({
      imports: [AppModule],
    }).compile();

    app = moduleFixture.createNestApplication();
    app.setGlobalPrefix('api');
    app.enableVersioning({ type: VersioningType.URI, defaultVersion: '1' });
    app.useGlobalPipes(new ValidationPipe({ whitelist: true, transform: true, forbidNonWhitelisted: true }));
    await app.init();
  });

  it('serves the versioned restaurant collection and rejects the unversioned path', async () => {
    await request(app.getHttpServer()).get('/api/restaurants').expect(404);
    await request(app.getHttpServer()).get('/api/v1/restaurants').expect(200);
  });

  it('creates dishes with a Location header and projects selected collection fields', async () => {
    const created = await request(app.getHttpServer())
      .post('/api/v1/dishes')
      .send({ name: 'Test Dish', priceSantim: 25000, restaurantId: 1 })
      .expect(201);
    expect(created.headers.location).toBe(`/api/v1/dishes/${created.body.id}`);

    const full = await request(app.getHttpServer()).get('/api/v1/dishes').expect(200);
    const projected = await request(app.getHttpServer()).get('/api/v1/dishes?fields=id,name').expect(200);
    expect(Object.keys(projected.body[0])).toEqual(['id', 'name']);
    expect(Object.keys(projected.body[0]).length).toBeLessThan(Object.keys(full.body[0]).length);
  });

  it('sorts by totalSantim descending and accepts comma-separated filters', async () => {
    const descending = await request(app.getHttpServer())
      .get('/api/v1/orders?sort=-totalSantim')
      .expect(200);
    expect(descending.body.data[0].totalSantim).toBe(72000);

    const multiFilter = await request(app.getHttpServer())
      .get('/api/v1/orders?status=PENDING,READY&area=Bole,Piassa')
      .expect(200);
    expect(multiFilter.body.data.length).toBe(3);
  });

  it('returns 204 for repeated DELETE requests', async () => {
    await request(app.getHttpServer()).delete('/api/v1/orders/14').expect(204).expect('');
    await request(app.getHttpServer()).delete('/api/v1/orders/14').expect(204).expect('');
  });

  afterEach(async () => {
    await app.close();
  });
});
