import { ValidationPipe } from "@nestjs/common";
import { NestFactory } from "@nestjs/core";
import { OrdersModule } from "./orders/orders.module";

async function bootstrap(): Promise<void> {
  const app = await NestFactory.create(OrdersModule);
  app.setGlobalPrefix("api");
  app.useGlobalPipes(new ValidationPipe({ whitelist: true, transform: true }));
  await app.listen(3000);
}

void bootstrap();
