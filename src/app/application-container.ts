import { Container } from 'inversify';
import mongoose from 'mongoose';
import type { Connection, Model } from 'mongoose';
import type { LoggerOptions } from 'pino';
import { ImportOffers } from '../import-offers.js';
import { MongoOfferService } from '../modules/offer/mongo-offer-service.js';
import { OFFER_MODEL_NAME, OFFER_SCHEMA } from '../modules/offer/offer-model.js';
import type { StoredOffer } from '../modules/offer/offer-model.js';
import type { OfferService } from '../modules/offer/offer-service.js';
import { MongoUserService } from '../modules/user/mongo-user-service.js';
import { USER_MODEL_NAME, USER_SCHEMA } from '../modules/user/user-model.js';
import type { StoredUser } from '../modules/user/user-model.js';
import type { UserService } from '../modules/user/user-service.js';
import { COMPONENT } from '../shared/components.js';
import type { Config } from '../shared/config/config.js';
import { ConvictConfig } from '../shared/config/convict-config.js';
import type { DatabaseClient } from '../shared/database/database-client.js';
import { MongoDatabaseClient } from '../shared/database/mongo-database-client.js';
import type { Logger } from '../shared/logger/logger.js';
import { PinoLogger } from '../shared/logger/pino-logger.js';
import { Application } from './application.js';

const PRETTY_TRANSPORT = {
  target: 'pino-pretty',
  options: { translateTime: 'SYS:standard' },
};

export function createApplicationContainer(isPretty: boolean): Container {
  const options: LoggerOptions = isPretty ? { transport: PRETTY_TRANSPORT } : {};
  const container = new Container({ defaultScope: 'Singleton' });

  container.bind<LoggerOptions>(COMPONENT.LoggerOptions).toConstantValue(options);
  container.bind<Logger>(COMPONENT.Logger).to(PinoLogger);
  container.bind<Config>(COMPONENT.Config).to(ConvictConfig);
  container.bind<Connection>(COMPONENT.MongoConnection).toDynamicValue(() => mongoose.createConnection());
  container.bind<DatabaseClient>(COMPONENT.DatabaseClient).to(MongoDatabaseClient);
  container.bind<Model<StoredUser>>(COMPONENT.UserModel).toDynamicValue(() =>
    container.get<Connection>(COMPONENT.MongoConnection).model(USER_MODEL_NAME, USER_SCHEMA));
  container.bind<Model<StoredOffer>>(COMPONENT.OfferModel).toDynamicValue(() =>
    container.get<Connection>(COMPONENT.MongoConnection).model(OFFER_MODEL_NAME, OFFER_SCHEMA));
  container.bind<UserService>(COMPONENT.UserService).to(MongoUserService);
  container.bind<OfferService>(COMPONENT.OfferService).to(MongoOfferService);
  container.bind(ImportOffers).toSelf();
  container.bind(Application).toSelf();

  return container;
}
