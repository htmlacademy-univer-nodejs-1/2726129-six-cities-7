import type { NextFunction, Request, Response } from 'express';
import { StatusCodes } from 'http-status-codes';
import { AuthErrorMessage, AuthSetting } from '../../../modules/auth/auth-constant.js';
import type { AuthService } from '../../../modules/auth/auth-service.js';
import { HttpError } from '../http-error.js';
import type { Middleware } from './middleware.js';

const MIDDLEWARE_NAME = 'ParseTokenMiddleware';
const WHITESPACE_PATTERN = /\s+/u;

export class ParseTokenMiddleware implements Middleware {
  constructor(private readonly authService: AuthService) {}

  public async execute(request: Request, _response: Response, next: NextFunction): Promise<void> {
    const authorizationHeader = request.headers.authorization;

    if (authorizationHeader === undefined) {
      next();
      return;
    }

    const [scheme, token, ...restParts] = authorizationHeader.trim().split(WHITESPACE_PATTERN);
    const isHeaderValid = restParts.length === 0
      && scheme.toLowerCase() === AuthSetting.AuthorizationScheme
      && Boolean(token);

    if (!isHeaderValid) {
      throw new HttpError(StatusCodes.UNAUTHORIZED, AuthErrorMessage.InvalidToken, MIDDLEWARE_NAME);
    }

    request.tokenPayload = await this.authService.verifyToken(token);
    next();
  }
}
