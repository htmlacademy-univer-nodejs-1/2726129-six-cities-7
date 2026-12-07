import type { NextFunction, Request, Response } from 'express';
import { StatusCodes } from 'http-status-codes';
import { AuthErrorMessage } from '../../../modules/auth/auth-constant.js';
import { HttpError } from '../http-error.js';
import type { Middleware } from './middleware.js';

const MIDDLEWARE_NAME = 'AnonymousOnlyMiddleware';

export class AnonymousOnlyMiddleware implements Middleware {
  constructor(private readonly message: string = AuthErrorMessage.AnonymousOnly) {}

  public execute(request: Request, _response: Response, next: NextFunction): void {
    if (request.tokenPayload) {
      throw new HttpError(StatusCodes.FORBIDDEN, this.message, MIDDLEWARE_NAME);
    }

    next();
  }
}
