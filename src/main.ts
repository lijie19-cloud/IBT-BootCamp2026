import { NestFactory } from '@nestjs/core';
import { VersioningType } from '@nestjs/common';
import { Logger } from 'nestjs-pino';

import { AppModule } from './app.module.js';
import { configureSwagger } from './common/swagger.js';
import { configureSecurityMiddleware } from './common/security-middleware.js';
import { resolve } from 'node:path';
import type { NestExpressApplication } from '@nestjs/platform-express';
import { appConfig, APP_CONFIG, type AppConfig } from './config/configuration.js';
import { checkRedisReadiness } from './queue/redis-readiness.js';

async function bootstrap(): Promise<void> {
  try {
    await checkRedisReadiness(appConfig.redisUrl);
  } catch (error) {
    if (appConfig.isProduction) throw error;
    process.stderr.write(
      `${error instanceof Error ? error.message : 'Redis startup check failed.'} Continuing without Redis in development.\n`,
    );
  }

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
