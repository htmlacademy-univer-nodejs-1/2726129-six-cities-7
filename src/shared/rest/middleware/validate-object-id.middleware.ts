import type { NextFunction, Request, Response } from 'express';
import { StatusCodes } from 'http-status-codes';
import { Types } from 'mongoose';
import { HttpError } from '../http-error.js';
import type { Middleware } from './middleware.js';

const OBJECT_ID_PATTERN = /^[0-9a-fA-F]{24}$/u;
const MIDDLEWARE_NAME = 'ValidateObjectIdMiddleware';

export class ValidateObjectIdMiddleware implements Middleware {
  constructor(private readonly parameterName: string) {}

  public execute({ params }: Request, _response: Response, next: NextFunction): void {
    const objectId = params[this.parameterName];

    if (typeof objectId === 'string' && OBJECT_ID_PATTERN.test(objectId) && Types.ObjectId.isValid(objectId)) {
      next();
      return;
    }

    throw new HttpError(
      StatusCodes.BAD_REQUEST,
      `Идентификатор «${objectId ?? ''}» имеет некорректный формат ObjectID.`,
      MIDDLEWARE_NAME,
    );
  }
}
