import type { NextFunction, Request, Response } from 'express';
import { StatusCodes } from 'http-status-codes';
import { AuthErrorMessage } from '../../../modules/auth/auth-constant.js';
import type { TokenPayload } from '../../../modules/auth/token-payload.js';
import type { DocumentExists } from '../../database/document-exists.js';
import { HttpError } from '../http-error.js';
import type { Middleware } from './middleware.js';

const MIDDLEWARE_NAME = 'PrivateRouteMiddleware';

export function getTokenPayload(
  request: Request,
  detail: string,
  message: string = AuthErrorMessage.Unauthorized,
): TokenPayload {
  if (!request.tokenPayload) {
    throw new HttpError(StatusCodes.UNAUTHORIZED, message, detail);
  }

  return request.tokenPayload;
}

export async function getAuthenticatedUserId(
  request: Request,
  userService: DocumentExists,
  detail: string,
): Promise<string> {
  const { id: userId } = getTokenPayload(request, detail);
  if (!await userService.exists(userId)) {
    throw new HttpError(StatusCodes.UNAUTHORIZED, AuthErrorMessage.UserNotFound, detail);
  }

  return userId;
}

export class PrivateRouteMiddleware implements Middleware {
  constructor(private readonly message: string = AuthErrorMessage.Unauthorized) {}

  public execute(request: Request, _response: Response, next: NextFunction): void {
    getTokenPayload(request, MIDDLEWARE_NAME, this.message);
    next();
  }
}
