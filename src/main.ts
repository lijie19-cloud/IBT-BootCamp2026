import { NestFactory } from '@nestjs/core';
import { VersioningType } from '@nestjs/common';
import { Logger } from 'nestjs-pino';

import { AppModule } from './app.module.js';
import { configureSwagger } from './common/swagger.js';
import { configureSecurityMiddleware } from './common/security-middleware.js';
import { resolve } from 'node:path';
import type { NestExpressApplication } from '@nestjs/platform-express';
import { APP_CONFIG, type AppConfig } from './config/configuration.js';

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

  configureSwagger(app);

  const port = app.get<AppConfig>(APP_CONFIG).port;
  await app.listen(port);

  app.get(Logger).log(`Addis Eats API listening on port ${port}`, 'Bootstrap');
}

void bootstrap();
