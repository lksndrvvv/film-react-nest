import { LoggerService, Module } from '@nestjs/common';
import { ConfigModule, ConfigService } from '@nestjs/config';

import { DevLogger } from './dev.logger';
import { JsonLogger } from './json.logger';
import { TSKVLogger } from './tskv.logger';

export const APP_LOGGER = Symbol('APP_LOGGER');

export function createLogger(format: string): LoggerService {
  switch (format) {
    case 'dev':
      return new DevLogger();
    case 'json':
      return new JsonLogger();
    case 'tskv':
      return new TSKVLogger();
    default:
      throw new Error('LOG_FORMAT должен быть dev, json или tskv');
  }
}

@Module({
  imports: [ConfigModule],
  providers: [
    {
      provide: APP_LOGGER,
      inject: [ConfigService],
      useFactory: (config: ConfigService): LoggerService =>
        createLogger(config.get<string>('LOG_FORMAT', 'dev')),
    },
  ],
  exports: [APP_LOGGER],
})
export class LoggerModule {}
