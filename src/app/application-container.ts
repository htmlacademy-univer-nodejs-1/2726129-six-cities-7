import { Container } from 'inversify';
import mongoose from 'mongoose';
import type { Connection, Model } from 'mongoose';
import type { LoggerOptions } from 'pino';
import { ImportOffers } from '../import-offers.js';
import type { AuthService } from '../modules/auth/auth-service.js';
import { JwtAuthService } from '../modules/auth/jwt-auth-service.js';
import { CommentController } from '../modules/comment/comment-controller.js';
import { COMMENT_MODEL_NAME, COMMENT_SCHEMA } from '../modules/comment/comment-model.js';
import type { StoredComment } from '../modules/comment/comment-model.js';
import type { CommentService } from '../modules/comment/comment-service.js';
import { MongoCommentService } from '../modules/comment/mongo-comment-service.js';
import { FavoriteController } from '../modules/favorite/favorite-controller.js';
import { FAVORITE_MODEL_NAME, FAVORITE_SCHEMA } from '../modules/favorite/favorite-model.js';
import type { StoredFavorite } from '../modules/favorite/favorite-model.js';
import type { FavoriteService } from '../modules/favorite/favorite-service.js';
import { MongoFavoriteService } from '../modules/favorite/mongo-favorite-service.js';
import { MongoOfferService } from '../modules/offer/mongo-offer-service.js';
import { OfferController } from '../modules/offer/offer-controller.js';
import { OFFER_MODEL_NAME, OFFER_SCHEMA } from '../modules/offer/offer-model.js';
import type { StoredOffer } from '../modules/offer/offer-model.js';
import type { OfferService } from '../modules/offer/offer-service.js';
import { MongoUserService } from '../modules/user/mongo-user-service.js';
import { UserController } from '../modules/user/user-controller.js';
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
import { AppExceptionFilter } from '../shared/rest/app-exception-filter.js';
import type { Controller } from '../shared/rest/controller.js';
import type { ExceptionFilter } from '../shared/rest/exception-filter.js';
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
  container.bind<Connection>(COMPONENT.MongoConnection).toDynamicValue(() => {
    const connection = mongoose.createConnection();
    connection.model(USER_MODEL_NAME, USER_SCHEMA);
    connection.model(OFFER_MODEL_NAME, OFFER_SCHEMA);
    connection.model(COMMENT_MODEL_NAME, COMMENT_SCHEMA);
    connection.model(FAVORITE_MODEL_NAME, FAVORITE_SCHEMA);
    return connection;
  });
  container.bind<DatabaseClient>(COMPONENT.DatabaseClient).to(MongoDatabaseClient);
  container.bind<Model<StoredUser>>(COMPONENT.UserModel).toDynamicValue(() =>
    container.get<Connection>(COMPONENT.MongoConnection).model<StoredUser>(USER_MODEL_NAME));
  container.bind<Model<StoredOffer>>(COMPONENT.OfferModel).toDynamicValue(() =>
    container.get<Connection>(COMPONENT.MongoConnection).model<StoredOffer>(OFFER_MODEL_NAME));
  container.bind<Model<StoredComment>>(COMPONENT.CommentModel).toDynamicValue(() =>
    container.get<Connection>(COMPONENT.MongoConnection).model<StoredComment>(COMMENT_MODEL_NAME));
  container.bind<Model<StoredFavorite>>(COMPONENT.FavoriteModel).toDynamicValue(() =>
    container.get<Connection>(COMPONENT.MongoConnection).model<StoredFavorite>(FAVORITE_MODEL_NAME));
  container.bind<UserService>(COMPONENT.UserService).to(MongoUserService);
  container.bind<AuthService>(COMPONENT.AuthService).to(JwtAuthService);
  container.bind<CommentService>(COMPONENT.CommentService).to(MongoCommentService);
  container.bind<FavoriteService>(COMPONENT.FavoriteService).to(MongoFavoriteService);
  container.bind<OfferService>(COMPONENT.OfferService).to(MongoOfferService);
  container.bind<ExceptionFilter>(COMPONENT.ExceptionFilter).to(AppExceptionFilter);
  container.bind<Controller>(COMPONENT.UserController).to(UserController);
  container.bind<Controller>(COMPONENT.OfferController).to(OfferController);
  container.bind<Controller>(COMPONENT.CommentController).to(CommentController);
  container.bind<Controller>(COMPONENT.FavoriteController).to(FavoriteController);
  container.bind(ImportOffers).toSelf();
  container.bind(Application).toSelf();

  return container;
}
