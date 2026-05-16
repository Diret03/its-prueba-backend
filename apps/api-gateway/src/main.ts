import { NestFactory } from '@nestjs/core';
import { ValidationPipe, Logger } from '@nestjs/common';
import { ApiGatewayModule } from './app.module';

async function bootstrap() {
  const app = await NestFactory.create(ApiGatewayModule);

  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true,
      forbidNonWhitelisted: true,
      transform: true,
    }),
  );

  // La app móvil (Expo) consume esta API desde otro origen.
  app.enableCors();

  const port = process.env.GATEWAY_PORT ?? 3000;
  await app.listen(port);
  Logger.log(`API Gateway escuchando en http://localhost:${port}`, 'Bootstrap');
}

bootstrap();
