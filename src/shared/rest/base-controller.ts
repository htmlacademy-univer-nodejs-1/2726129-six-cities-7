import { Router } from 'express';
import type { Response } from 'express';
import asyncHandler from 'express-async-handler';
import { StatusCodes } from 'http-status-codes';
import { injectable } from 'inversify';
import type { Logger } from '../logger/logger.js';
import type { Controller } from './controller.js';
import type { Route } from './route.js';

const DEFAULT_CONTENT_TYPE = 'application/json';

@injectable()
export abstract class BaseController implements Controller {
  public readonly router: Router;

  constructor(protected readonly logger: Logger) {
    this.router = Router();
  }

  public addRoute(route: Route): void {
    const wrappedHandler = asyncHandler(route.handler.bind(this));
    const middlewareHandlers = route.middlewares?.map(
      (middleware) => asyncHandler(middleware.execute.bind(middleware)),
    );
    const allHandlers = middlewareHandlers ? [...middlewareHandlers, wrappedHandler] : [wrappedHandler];

    this.router[route.method](route.path, ...allHandlers);
    this.logger.info('Зарегистрирован маршрут', {
      method: route.method.toUpperCase(),
      path: route.path,
    });
  }

  public send<T>(response: Response, statusCode: number, data: T): void {
    response.type(DEFAULT_CONTENT_TYPE).status(statusCode).json(data);
  }

  public sendOk<T>(response: Response, data: T): void {
    this.send(response, StatusCodes.OK, data);
  }

  public sendCreated<T>(response: Response, data: T): void {
    this.send(response, StatusCodes.CREATED, data);
  }

  public sendNoContent(response: Response): void {
    response.status(StatusCodes.NO_CONTENT).end();
  }
}
