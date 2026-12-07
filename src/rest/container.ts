import { Container } from 'inversify';
import type { LoggerOptions } from 'pino';
import { Config } from '../shared/libs/config/config.js';
import { MongoDatabase } from '../shared/libs/database/mongo-database.js';
import { Logger } from '../shared/libs/logger/logger.js';
import { OfferModel, OfferModelToken } from '../shared/modules/offer/offer.model.js';
import { OfferService } from '../shared/modules/offer/offer.service.js';
import { UserModel, UserModelToken } from '../shared/modules/user/user.model.js';
import { UserService } from '../shared/modules/user/user.service.js';
import { Application } from './application.js';

export function createContainer(pretty: boolean): Container {
  const container = new Container({ defaultScope: 'Singleton' });
  container.bind<LoggerOptions>('LoggerOptions').toConstantValue(
    pretty ? { transport: { target: 'pino-pretty' } } : {},
  );
  container.bind(Logger).toSelf();
  container.bind(Config).toSelf();
  container.bind(Application).toSelf();
  container.bind(MongoDatabase).toSelf();
  container.bind(OfferModelToken).toConstantValue(OfferModel);
  container.bind(OfferService).toSelf();
  container.bind(UserModelToken).toConstantValue(UserModel);
  container.bind(UserService).toSelf();
  return container;
}
