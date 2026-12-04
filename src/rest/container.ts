import { Container } from 'inversify';
import type { LoggerOptions } from 'pino';
import { Config } from '../shared/libs/config/config.js';
import { Logger } from '../shared/libs/logger/logger.js';
import { Application } from './application.js';

export function createContainer(pretty: boolean): Container {
  const container = new Container({ defaultScope: 'Singleton' });
  container.bind<LoggerOptions>('LoggerOptions').toConstantValue(
    pretty ? { transport: { target: 'pino-pretty' } } : {},
  );
  container.bind(Logger).toSelf();
  container.bind(Config).toSelf();
  container.bind(Application).toSelf();
  return container;
}
