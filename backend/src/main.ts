import { NestFactory } from '@nestjs/core';
import { ConfigService } from '@nestjs/config';

import { AppModule } from './app.module';
import { APP_LOGGER } from './logger/logger.module';

async function bootstrap() {
  const app = await NestFactory.create(AppModule, { bufferLogs: true });
  app.useLogger(app.get(APP_LOGGER));

  const configService = app.get(ConfigService);

  const port = configService.get<number>('PORT', 3000);

  app.setGlobalPrefix('api/afisha');

  app.enableCors();

  await app.listen(port);
}

void bootstrap();
