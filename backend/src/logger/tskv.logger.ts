import { Injectable } from '@nestjs/common';

import { StructuredLogger } from './structured.logger';

@Injectable()
export class TSKVLogger extends StructuredLogger {
  private escape(value: string): string {
    return value
      .replace(/\\/g, '\\\\')
      .replace(/\t/g, '\\t')
      .replace(/\n/g, '\\n')
      .replace(/\r/g, '\\r')
      .replace(/\0/g, '\\0');
  }

  formatMessage(
    level: string,
    message: unknown,
    ...optionalParams: unknown[]
  ): string {
    const serializedMessage =
      typeof message === 'string'
        ? message
        : JSON.stringify(message, (_key, value) =>
            value instanceof Error
              ? { name: value.name, message: value.message, stack: value.stack }
              : value,
          ) ?? String(message);

    return [
      'tskv',
      `level=${this.escape(level)}`,
      `message=${this.escape(serializedMessage)}`,
      `optionalParams=${this.escape(JSON.stringify(optionalParams))}`,
    ].join('\t');
  }
}
