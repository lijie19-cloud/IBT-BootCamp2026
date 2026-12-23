import type { INestApplication } from '@nestjs/common';
import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger';
import { appConfig } from '../config/configuration.js';
import { enrichOpenApi } from './openapi-details.js';

export function createApiDocument(app: INestApplication) {
  const swaggerConfig = new DocumentBuilder()
    .setTitle('Addis Eats API')
    .setDescription(
      'Browse restaurants and dishes, create customer orders, and manage order status. Protected requests use bearer tokens.',
    )
    .setVersion('1.0')
    .addTag('restaurants', 'Restaurant listings and restaurant-scoped orders.')
    .addTag('dishes', 'Menu dish listings and dish creation.')
    .addTag('orders', 'Order search, creation, status updates, and deletion.')
    .addTag('system', 'Health and timing utilities.')
    .addBearerAuth()
    .build();
  return enrichOpenApi(SwaggerModule.createDocument(app, swaggerConfig));
}

export function configureSwagger(app: INestApplication, mode: string = appConfig.nodeEnv): void {
  if (mode === 'production') return;
  const document = createApiDocument(app);
  SwaggerModule.setup('docs', app, document);
}
