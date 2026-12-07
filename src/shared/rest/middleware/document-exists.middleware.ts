import type { NextFunction, Request, Response } from 'express';
import { StatusCodes } from 'http-status-codes';
import type { DocumentExists } from '../../database/document-exists.js';
import { HttpError } from '../http-error.js';
import type { Middleware } from './middleware.js';

export const DocumentIdSource = {
  Params: 'params',
  Body: 'body',
} as const;

export type DocumentIdSourceType = typeof DocumentIdSource[keyof typeof DocumentIdSource];

const MIDDLEWARE_NAME = 'DocumentExistsMiddleware';

function extractDocumentId(
  request: Request,
  parameterName: string,
  source: DocumentIdSourceType,
): string | undefined {
  if (source === DocumentIdSource.Body) {
    const body = request.body as Record<string, unknown> | undefined;
    const value = body?.[parameterName];
    return typeof value === 'string' ? value : undefined;
  }

  return request.params[parameterName];
}

export class DocumentExistsMiddleware implements Middleware {
  constructor(
    private readonly service: DocumentExists,
    private readonly entityName: string,
    private readonly parameterName: string,
    private readonly source: DocumentIdSourceType = DocumentIdSource.Params,
  ) {}

  public async execute(request: Request, _response: Response, next: NextFunction): Promise<void> {
    const documentId = extractDocumentId(request, this.parameterName, this.source);

    if (!documentId || !await this.service.exists(documentId)) {
      throw new HttpError(
        StatusCodes.NOT_FOUND,
        `Сущность «${this.entityName}» с идентификатором «${documentId ?? ''}» не найдена.`,
        MIDDLEWARE_NAME,
      );
    }

    next();
  }
}
