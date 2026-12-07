import type { Request, Response } from 'express';
import { StatusCodes } from 'http-status-codes';
import { inject, injectable } from 'inversify';
import mongoose from 'mongoose';
import { COMPONENT } from '../../shared/components.js';
import { MongoErrorCode } from '../../shared/database/mongo-error-code.js';
import type { Logger } from '../../shared/logger/logger.js';
import { BaseController } from '../../shared/rest/base-controller.js';
import { HttpError } from '../../shared/rest/http-error.js';
import { HttpMethod } from '../../shared/rest/http-method.js';
import { ValidateDtoMiddleware } from '../../shared/rest/middleware/validate-dto.middleware.js';
import { fillDto } from '../../shared/rest/transform-dto.js';
import { CreateUserDto } from './dto/create-user.dto.js';
import { LoginUserDto } from './dto/login-user.dto.js';
import { UserRdo } from './rdo/user.rdo.js';
import type { UserService } from './user-service.js';

const UserRoute = {
  Register: '/register',
  Login: '/login',
  Logout: '/logout',
  Avatar: '/avatar',
} as const;

const CONTROLLER_NAME = 'UserController';

function createEmailConflictError(email: string): HttpError {
  return new HttpError(
    StatusCodes.CONFLICT,
    `Пользователь с email «${email}» уже существует.`,
    CONTROLLER_NAME,
  );
}

@injectable()
export class UserController extends BaseController {
  constructor(
    @inject(COMPONENT.Logger) logger: Logger,
    @inject(COMPONENT.UserService) private readonly userService: UserService,
  ) {
    super(logger);

    this.addRoute({
      path: UserRoute.Register,
      method: HttpMethod.Post,
      handler: this.create,
      middlewares: [new ValidateDtoMiddleware(CreateUserDto)],
    });
    this.addRoute({
      path: UserRoute.Login,
      method: HttpMethod.Post,
      handler: this.login,
      middlewares: [new ValidateDtoMiddleware(LoginUserDto)],
    });
    this.addRoute({ path: UserRoute.Login, method: HttpMethod.Get, handler: UserController.checkAuthenticate });
    this.addRoute({ path: UserRoute.Logout, method: HttpMethod.Post, handler: UserController.logout });
    this.addRoute({ path: UserRoute.Avatar, method: HttpMethod.Post, handler: UserController.uploadAvatar });
  }

  public async create(
    request: Request<Record<string, string>, Record<string, unknown>, CreateUserDto>,
    response: Response,
  ): Promise<void> {
    const existingUser = await this.userService.findByEmail(request.body.email);
    if (existingUser) {
      throw createEmailConflictError(request.body.email);
    }

    try {
      const createdUser = await this.userService.create(request.body);
      this.sendCreated(response, fillDto(UserRdo, createdUser));
    } catch (error) {
      if (error instanceof mongoose.mongo.MongoServerError && error.code === MongoErrorCode.DuplicateKey) {
        throw createEmailConflictError(request.body.email);
      }

      throw error;
    }
  }

  public async login(
    request: Request<Record<string, string>, Record<string, unknown>, LoginUserDto>,
  ): Promise<void> {
    const user = await this.userService.verifyCredentials(request.body);
    if (!user) {
      throw new HttpError(StatusCodes.UNAUTHORIZED, 'Неверный email или пароль.', CONTROLLER_NAME);
    }

    throw new HttpError(
      StatusCodes.NOT_IMPLEMENTED,
      'Выдача токена авторизации будет реализована в следующем модуле.',
      CONTROLLER_NAME,
    );
  }

  private static checkAuthenticate(): void {
    throw new HttpError(
      StatusCodes.NOT_IMPLEMENTED,
      'Проверка состояния авторизации будет реализована в следующем модуле.',
      CONTROLLER_NAME,
    );
  }

  private static logout(): void {
    throw new HttpError(
      StatusCodes.NOT_IMPLEMENTED,
      'Завершение пользовательского сеанса будет реализовано в следующем модуле.',
      CONTROLLER_NAME,
    );
  }

  private static uploadAvatar(): void {
    throw new HttpError(
      StatusCodes.NOT_IMPLEMENTED,
      'Загрузка аватара будет реализована в следующем задании.',
      CONTROLLER_NAME,
    );
  }
}
