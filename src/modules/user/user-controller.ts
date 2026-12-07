import { unlink } from 'node:fs/promises';
import type { Request, Response } from 'express';
import { StatusCodes } from 'http-status-codes';
import { inject, injectable } from 'inversify';
import mongoose from 'mongoose';
import { COMPONENT } from '../../shared/components.js';
import type { Config } from '../../shared/config/config.js';
import { MongoErrorCode } from '../../shared/database/mongo-error-code.js';
import type { Logger } from '../../shared/logger/logger.js';
import { BaseController } from '../../shared/rest/base-controller.js';
import { HttpError } from '../../shared/rest/http-error.js';
import { HttpMethod } from '../../shared/rest/http-method.js';
import { AnonymousOnlyMiddleware } from '../../shared/rest/middleware/anonymous-only.middleware.js';
import { getTokenPayload, PrivateRouteMiddleware } from '../../shared/rest/middleware/private-route.middleware.js';
import { UploadFileMiddleware } from '../../shared/rest/middleware/upload-file.middleware.js';
import { ValidateDtoMiddleware } from '../../shared/rest/middleware/validate-dto.middleware.js';
import { StaticRoute } from '../../shared/rest/static-route.js';
import { fillDto } from '../../shared/rest/transform-dto.js';
import { AuthErrorMessage } from '../auth/auth-constant.js';
import type { AuthService } from '../auth/auth-service.js';
import { CreateUserDto } from './dto/create-user.dto.js';
import { LoginUserDto } from './dto/login-user.dto.js';
import { AuthTokenRdo } from './rdo/auth-token.rdo.js';
import { UploadUserAvatarRdo } from './rdo/upload-user-avatar.rdo.js';
import { UserRdo } from './rdo/user.rdo.js';
import type { UserService } from './user-service.js';

const UserRoute = {
  Register: '/register',
  Login: '/login',
  Logout: '/logout',
  Avatar: '/avatar',
} as const;

const CONTROLLER_NAME = 'UserController';
const AVATAR_FIELD_NAME = 'avatar';
const MIN_AVATAR_FILE_SIZE_BYTES = 1;
const ALLOWED_AVATAR_MIME_TYPES = ['image/jpeg', 'image/png'] as const;
const AVATAR_MIME_ERROR_MESSAGE = 'Допускается загрузка аватара только в формате .jpg или .png.';

function createEmailConflictError(email: string): HttpError {
  return new HttpError(
    StatusCodes.CONFLICT,
    `Пользователь с email «${email}» уже существует.`,
    CONTROLLER_NAME,
  );
}

async function removeUploadedFile(filePath: string, logger: Logger): Promise<void> {
  try {
    await unlink(filePath);
  } catch (cleanupError) {
    logger.error('Не удалось удалить загруженный файл после ошибки сохранения аватара', cleanupError);
  }
}

@injectable()
export class UserController extends BaseController {
  constructor(
    @inject(COMPONENT.Logger) logger: Logger,
    @inject(COMPONENT.Config) private readonly config: Config,
    @inject(COMPONENT.UserService) private readonly userService: UserService,
    @inject(COMPONENT.AuthService) private readonly authService: AuthService,
  ) {
    super(logger);

    const privateRouteMiddleware = new PrivateRouteMiddleware();

    this.addRoute({
      path: UserRoute.Register,
      method: HttpMethod.Post,
      handler: this.create,
      middlewares: [new AnonymousOnlyMiddleware(), new ValidateDtoMiddleware(CreateUserDto)],
    });
    this.addRoute({
      path: UserRoute.Login,
      method: HttpMethod.Post,
      handler: this.login,
      middlewares: [new ValidateDtoMiddleware(LoginUserDto)],
    });
    this.addRoute({
      path: UserRoute.Login,
      method: HttpMethod.Get,
      handler: this.checkAuthenticate,
      middlewares: [privateRouteMiddleware],
    });
    this.addRoute({
      path: UserRoute.Logout,
      method: HttpMethod.Post,
      handler: this.logout,
      middlewares: [privateRouteMiddleware],
    });
    this.addRoute({
      path: UserRoute.Avatar,
      method: HttpMethod.Post,
      handler: this.uploadAvatar,
      middlewares: [
        privateRouteMiddleware,
        new UploadFileMiddleware(
          this.config.uploadDirectory,
          AVATAR_FIELD_NAME,
          ALLOWED_AVATAR_MIME_TYPES,
          AVATAR_MIME_ERROR_MESSAGE,
        ),
      ],
    });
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
    response: Response,
  ): Promise<void> {
    const user = await this.authService.verify(request.body);
    const token = await this.authService.authenticate(user);
    this.sendOk(response, fillDto(AuthTokenRdo, { token }));
  }

  public async checkAuthenticate(request: Request, response: Response): Promise<void> {
    const { id: userId } = getTokenPayload(request, CONTROLLER_NAME);
    const user = await this.userService.findById(userId);
    if (!user) {
      throw new HttpError(StatusCodes.UNAUTHORIZED, AuthErrorMessage.UserNotFound, CONTROLLER_NAME);
    }

    this.sendOk(response, fillDto(UserRdo, user));
  }

  public logout(request: Request, response: Response): void {
    this.authService.revokeToken(getTokenPayload(request, CONTROLLER_NAME));
    this.sendNoContent(response);
  }

  public async uploadAvatar(request: Request, response: Response): Promise<void> {
    if (!request.file) {
      throw new HttpError(
        StatusCodes.BAD_REQUEST,
        'Файл аватара не передан в поле avatar.',
        CONTROLLER_NAME,
      );
    }

    if (request.file.size < MIN_AVATAR_FILE_SIZE_BYTES) {
      await removeUploadedFile(request.file.path, this.logger);
      throw new HttpError(
        StatusCodes.BAD_REQUEST,
        'Файл аватара не может быть пустым.',
        CONTROLLER_NAME,
      );
    }

    const { id: userId } = getTokenPayload(request, CONTROLLER_NAME);
    const avatarPath = `${StaticRoute.Upload}/${request.file.filename}`;

    let updatedUser;
    try {
      updatedUser = await this.userService.updateById(userId, { avatar: avatarPath });
    } catch (error) {
      await removeUploadedFile(request.file.path, this.logger);
      throw error;
    }

    if (!updatedUser) {
      await removeUploadedFile(request.file.path, this.logger);
      throw new HttpError(StatusCodes.UNAUTHORIZED, AuthErrorMessage.UserNotFound, CONTROLLER_NAME);
    }

    this.sendCreated(response, fillDto(UploadUserAvatarRdo, { avatar: avatarPath }));
  }
}
