import { INestApplication, VersioningType } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import request from 'supertest';
import { AppModule } from '../src/app.module.js';
import { AppService } from '../src/app.service.js';
import { SecurityThrottlerGuard } from '../src/common/guards/security-throttler.guard.js';
import { BlockController } from '../src/blocking/block.controller.js';
import { AUTHZ_SEED_USERS } from '../src/auth/users.seed.js';

describe('All controller routes by role', () => {
  let app: INestApplication;
  const roles = ['anonymous','customer','staff','courier','restaurant'] as const;
  const tokens: Record<string,string> = {};
  beforeAll(async () => {
    vi.spyOn(SecurityThrottlerGuard.prototype, "canActivate").mockResolvedValue(true);
    const module = await Test.createTestingModule({ imports: [AppModule] }).compile();
    app = module.createNestApplication();
    app.setGlobalPrefix('api');
    app.enableVersioning({ type: VersioningType.URI, defaultVersion: '1' });
    vi.spyOn(module.get(AppService), 'getSlow').mockResolvedValue('done');
    vi.spyOn(module.get(BlockController), 'runInWorker').mockResolvedValue({ elapsedMs: 1 });
    await app.init();
    for (const role of roles.slice(1)) {
      const user = AUTHZ_SEED_USERS.find(u => u.roles.includes(role as 'customer'|'staff'|'courier'|'restaurant'))!;
      const response = await request(app.getHttpServer()).post('/api/v1/auth/login')
        .send({ email: user.email, password: user.password }).expect(200);
      tokens[role] = response.body.accessToken;
    }
  }, 60000);
  afterAll(async () => { vi.restoreAllMocks(); await app?.close(); });
  // Bodies exercise validation where authorization succeeds. Missing resources
  // use an ID outside the fixture range. Statuses are in the role order above.
  const routes: Array<[string,string,number[],object?]> = [
    ['GET','/',[401,200,200,200,200]],
    ['GET','/auth/me',[401,200,200,200,200]],
    ['POST','/auth/logout',[401,204,204,204,204]],
    ['POST','/auth/login',[400,400,400,400,400],{}],
    ['POST','/auth/register',[400,400,400,400,400],{}],
    ['POST','/auth/refresh',[400,400,400,400,400],{}],
    ['GET','/health',[200,200,200,200,200]],
    ['GET','/slow',[401,200,200,200,200]],
    ['GET','/block/blocking?ms=1',[200,200,200,200,200]],
    ['GET','/block/worker?ms=1',[200,200,200,200,200]],
    ['GET','/restaurants',[200,200,200,200,200]],
    ['GET','/restaurants/1/dishes',[200,200,200,200,200]],
    ['GET','/restaurants/1/orders',[401,200,200,403,403]],
    ['GET','/dishes',[401,200,200,200,200]],
    ['GET','/dishes/1',[401,200,200,200,200]],
    ['POST','/dishes',[401,403,403,403,400],{}],
    ['PATCH','/dishes/1',[401,403,403,403,200],{name:'Matrix dish'}],
    ['POST','/dishes/1/image',[401,403,403,403,400]],
    ['POST','/restaurants/1/image',[401,403,403,403,400]],
    ['GET','/orders',[401,200,200,403,403]],
    ['GET','/orders/by-area?area=Bole',[401,200,200,403,403]],
    ['GET','/orders/1',[401,200,200,403,403]],
    ['POST','/orders',[401,400,403,403,403],{}],
    ['PATCH','/orders/999999',[401,404,404,404,403],{status:'CONFIRMED'}],
    ['DELETE','/orders/999999',[401,403,204,403,403]],
    ['POST','/support-messages',[400,400,400,400,400],{}],
    ['GET','/support-messages/missing',[404,404,404,404,404]],
  ];
  for (const [method,path,expected,body] of routes) {
    roles.forEach((role,index) => {
      it(method+' '+path+' as '+role, async () => {
        const http = request(app.getHttpServer());
        const url = '/api/v1'+path;
        const req = method === 'GET' ? http.get(url) : method === 'POST' ? http.post(url) :
          method === 'PATCH' ? http.patch(url) : http.delete(url);
        if (tokens[role]) req.set('Authorization','Bearer '+tokens[role]);
        if (body) req.send(body);
        await req.expect(expected[index]);
      });
    });
  }
});

