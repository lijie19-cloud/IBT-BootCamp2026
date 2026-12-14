import { NestFactory } from '@nestjs/core';
import { ValidationPipe, VersioningType } from '@nestjs/common';
import { Logger, PinoLogger } from 'nestjs-pino';

import { AppModule } from './app.module.js';
import { AllExceptionsFilter } from './common/filters/all-exceptions.filter.js';
import { configureSwagger } from './common/swagger.js';
import { configureSecurityMiddleware } from './common/security-middleware.js';
import { resolve } from 'node:path';
import type { NestExpressApplication } from '@nestjs/platform-express';

async function bootstrap(): Promise<void> {
  const app = await NestFactory.create<NestExpressApplication>(AppModule, {
    bufferLogs: true,
    bodyParser: false,
  });
  app.useLogger(app.get(Logger));

  configureSecurityMiddleware(app);
  app.enableShutdownHooks();
  app.useStaticAssets(resolve(import.meta.dirname, '../starter/public'));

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
  app.useGlobalFilters(new AllExceptionsFilter(await app.resolve(PinoLogger)));

  configureSwagger(app);

  const port = Number(process.env.PORT) || 3000;
  await app.listen(port);

  app.get(Logger).log(`Addis Eats API listening on port ${port}`, 'Bootstrap');
}

void bootstrap();
