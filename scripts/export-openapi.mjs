import { writeFile } from 'node:fs/promises';
import { NestFactory } from '@nestjs/core';
import { VersioningType } from '@nestjs/common';
import { AppModule } from '../dist/app.module.js';
import { createApiDocument } from '../dist/common/swagger.js';

const app = await NestFactory.create(AppModule, { logger: false, abortOnError: false });
app.setGlobalPrefix('api');
app.enableVersioning({ type: VersioningType.URI, defaultVersion: '1' });
await writeFile(new URL('../openapi.json', import.meta.url), JSON.stringify(createApiDocument(app), null, 2) + '\n');
await app.close();
process.exit(0);
