import type { NextFunction, Request, Response } from 'express';
import { StatusCodes } from 'http-status-codes';
import type { DocumentExists } from '../../database/document-exists.js';
import { HttpError } from '../http-error.js';
import type { Middleware } from './middleware.js';

const MIDDLEWARE_NAME = 'DocumentExistsMiddleware';

export function createDocumentNotFoundError(
  entityName: string,
  documentId: string | undefined,
  detail: string,
): HttpError {
  return new HttpError(
    StatusCodes.NOT_FOUND,
    `Сущность «${entityName}» с идентификатором «${documentId ?? ''}» не найдена.`,
    detail,
  );
}

export class DocumentExistsMiddleware implements Middleware {
  constructor(
    private readonly service: DocumentExists,
    private readonly entityName: string,
    private readonly parameterName: string,
  ) {}

  public async execute(request: Request, _response: Response, next: NextFunction): Promise<void> {
    const documentId = request.params[this.parameterName];

    if (!documentId || !await this.service.exists(documentId)) {
      throw createDocumentNotFoundError(this.entityName, documentId, MIDDLEWARE_NAME);
    }

    next();
  }
}
