import path from 'node:path';
import { fileURLToPath } from 'node:url';
import cors from 'cors';
import express from 'express';
import asyncHandler from 'express-async-handler';
import type { Express, NextFunction, Request, Response } from 'express';
import { StatusCodes } from 'http-status-codes';
import { inject, injectable } from 'inversify';
import type { AuthService } from '../modules/auth/auth-service.js';
import { COMPONENT } from '../shared/components.js';
import type { Config } from '../shared/config/config.js';
import type { DatabaseClient } from '../shared/database/database-client.js';
import type { Logger } from '../shared/logger/logger.js';
import type { Controller } from '../shared/rest/controller.js';
import type { ExceptionFilter } from '../shared/rest/exception-filter.js';
import { HttpError } from '../shared/rest/http-error.js';
import { ParseTokenMiddleware } from '../shared/rest/middleware/parse-token.middleware.js';
import { StaticRoute } from '../shared/rest/static-route.js';

const ApiRoute = {
  Offers: '/offers',
  Favorites: '/favorites',
  Users: '/users',
} as const;

const APPLICATION_NAME = 'Application';
const SERVER_ERROR_EVENT = 'error';
const STATIC_FILES_DIRECTORY = fileURLToPath(new URL('../../static', import.meta.url));

function handleNotFoundRoute(request: Request, _response: Response, next: NextFunction): void {
  next(new HttpError(
    StatusCodes.NOT_FOUND,
    `Маршрут ${request.method} ${request.originalUrl} не найден.`,
    APPLICATION_NAME,
  ));
}

@injectable()
export class Application {
  private readonly server: Express;

  constructor(
    @inject(COMPONENT.Logger) private readonly logger: Logger,
    @inject(COMPONENT.Config) private readonly config: Config,
    @inject(COMPONENT.DatabaseClient) private readonly databaseClient: DatabaseClient,
    @inject(COMPONENT.ExceptionFilter) private readonly exceptionFilter: ExceptionFilter,
    @inject(COMPONENT.AuthService) private readonly authService: AuthService,
    @inject(COMPONENT.OfferController) private readonly offerController: Controller,
    @inject(COMPONENT.CommentController) private readonly commentController: Controller,
    @inject(COMPONENT.FavoriteController) private readonly favoriteController: Controller,
    @inject(COMPONENT.UserController) private readonly userController: Controller,
  ) {
    this.server = express();
  }

  public async init(): Promise<void> {
    this.logger.info('Инициализация приложения');

    await this.initDatabase();

    try {
      this.initMiddleware();
      this.initControllers();
      this.initExceptionFilters();
      await this.initServer();
    } catch (error) {
      try {
        await this.databaseClient.disconnect();
      } catch (disconnectError) {
        this.logger.error('Не удалось закрыть соединение с MongoDB после ошибки старта', disconnectError);
      }

      throw error;
    }
  }

  private async initDatabase(): Promise<void> {
    await this.databaseClient.connect(this.config.databaseUri);
  }

  private initMiddleware(): void {
    this.server.use(cors());
    this.server.use(express.json());
    this.server.use(
      StaticRoute.Upload,
      express.static(path.resolve(this.config.uploadDirectory)),
    );
    this.server.use(
      StaticRoute.Static,
      express.static(STATIC_FILES_DIRECTORY),
    );

    const parseTokenMiddleware = new ParseTokenMiddleware(this.authService);
    this.server.use(asyncHandler(parseTokenMiddleware.execute.bind(parseTokenMiddleware)));
  }

  private initControllers(): void {
    this.server.use(ApiRoute.Offers, this.offerController.router);
    this.server.use(ApiRoute.Offers, this.commentController.router);
    this.server.use(ApiRoute.Favorites, this.favoriteController.router);
    this.server.use(ApiRoute.Users, this.userController.router);
    this.server.use(handleNotFoundRoute);
  }

  private initExceptionFilters(): void {
    this.server.use(this.exceptionFilter.catch.bind(this.exceptionFilter));
  }

  private async initServer(): Promise<void> {
    const { port } = this.config;

    await new Promise<void>((resolve, reject) => {
      const httpServer = this.server.listen(port, () => {
        httpServer.off(SERVER_ERROR_EVENT, reject);
        httpServer.on(SERVER_ERROR_EVENT, (serverError) => {
          this.logger.error('Ошибка HTTP-сервера', serverError);
        });
        this.logger.info('Сервер запущен', { port });
        resolve();
      });
      httpServer.once(SERVER_ERROR_EVENT, reject);
    });
  }
}
