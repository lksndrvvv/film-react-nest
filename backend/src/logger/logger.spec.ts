import { DevLogger } from './dev.logger';
import { JsonLogger } from './json.logger';
import { TSKVLogger } from './tskv.logger';
import { createLogger } from './logger.module';

describe('JsonLogger', () => {
  const logger = new JsonLogger();

  it('сохраняет уровень, объект сообщения и плоский список параметров', () => {
    expect(
      JSON.parse(logger.formatMessage('log', { id: 1 }, 'ctx', 42)),
    ).toEqual({
      level: 'log',
      message: { id: 1 },
      optionalParams: ['ctx', 42],
    });
  });

  it('экранирует специальные символы и записывает исключения', () => {
    const error = new Error('Ошибка\nсервера');
    const result = JSON.parse(logger.formatMessage('error', error));
    expect(result.message).toEqual({
      name: 'Error',
      message: error.message,
      stack: error.stack,
    });
    expect(result.optionalParams).toEqual([]);
    expect(logger.formatMessage('log', 'a\tb\nc')).not.toContain('\n');
  });

  it('сохраняет null и числовые значения', () => {
    expect(JSON.parse(logger.formatMessage('log', null, 0))).toEqual({
      level: 'log',
      message: null,
      optionalParams: [0],
    });
  });
});

describe('TSKVLogger', () => {
  const logger = new TSKVLogger();

  it('формирует плоскую запись с полями, разделёнными табуляцией', () => {
    expect(logger.formatMessage('log', 'hello', 'ctx', 1)).toBe(
      'tskv\tlevel=log\tmessage=hello\toptionalParams=["ctx",1]',
    );
  });

  it('экранирует обратную косую черту, табуляцию, перенос строки и нулевой байт', () => {
    expect(logger.formatMessage('warn', 'a\\b\tc\nd\re\0')).toBe(
      'tskv\tlevel=warn\tmessage=a\\\\b\\tc\\nd\\re\\0\toptionalParams=[]',
    );
  });

  it('сериализует вложенные объекты и null', () => {
    expect(logger.formatMessage('log', { nested: { id: 1 } })).toContain(
      'message={"nested":{"id":1}}',
    );
    expect(logger.formatMessage('log', null)).toContain('message=null');
  });
});

describe.each([
  ['JSON', new JsonLogger()],
  ['TSKV', new TSKVLogger()],
])('%s logger output', (_name, logger) => {
  afterEach(() => jest.restoreAllMocks());

  it.each([
    ['log', 'log'],
    ['error', 'error'],
    ['warn', 'warn'],
    ['debug', 'debug'],
    ['verbose', 'log'],
    ['fatal', 'error'],
  ] as const)(
    'метод %s выводит один отформатированный лог',
    (level, output) => {
      const spy = jest
        .spyOn(console, output)
        .mockImplementation(() => undefined);
      logger[level]('message', 'context', 42);
      expect(spy).toHaveBeenCalledTimes(1);
      expect(spy).toHaveBeenCalledWith(
        logger.formatMessage(level, 'message', 'context', 42),
      );
    },
  );
});

describe('Выбор логгера', () => {
  it.each([
    ['dev', DevLogger],
    ['json', JsonLogger],
    ['tskv', TSKVLogger],
  ] as const)('подключает формат %s', (format, implementation) => {
    expect(createLogger(format)).toBeInstanceOf(implementation);
  });

  it('отклоняет неизвестный формат', () => {
    expect(() => createLogger('invalid')).toThrow('LOG_FORMAT');
  });
});
