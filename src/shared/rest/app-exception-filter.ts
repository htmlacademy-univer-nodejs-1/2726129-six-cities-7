import type { NextFunction, Request, Response } from 'express';
import { StatusCodes } from 'http-status-codes';
import { inject, injectable } from 'inversify';
import { COMPONENT } from '../components.js';
import type { Logger } from '../logger/logger.js';
import type { ExceptionFilter } from './exception-filter.js';
import { HttpError } from './http-error.js';
import { ValidationError } from './validation-error.js';
import type { ValidationErrorDetail } from './validation-error.js';

const INTERNAL_SERVER_ERROR_MESSAGE = 'Внутренняя ошибка сервера.';
const INVALID_JSON_ERROR_MESSAGE = 'Некорректный формат JSON в теле запроса.';
const DEFAULT_HTTP_ERROR_DETAIL = 'HttpError';

type BodyParserSyntaxError = SyntaxError & {
  status?: number;
  body?: unknown;
};

type ValidationErrorResponseBody = {
  error: string;
  details: ValidationErrorDetail[];
};

function isMalformedJsonError(error: Error): error is BodyParserSyntaxError {
  return error instanceof SyntaxError
    && 'body' in error
    && (error as BodyParserSyntaxError).status === StatusCodes.BAD_REQUEST;
}

function createErrorResponse(message: string): { error: string } {
  return { error: message };
}

function createValidationErrorResponse(
  message: string,
  details: ValidationErrorDetail[],
): ValidationErrorResponseBody {
  return { error: message, details };
}

@injectable()
export class AppExceptionFilter implements ExceptionFilter {
  constructor(@inject(COMPONENT.Logger) private readonly logger: Logger) {}

  public catch(error: Error, request: Request, response: Response, next: NextFunction): void {
    if (response.headersSent) {
      next(error);
      return;
    }

    if (error instanceof ValidationError) {
      this.handleValidationError(error, request, response);
      return;
    }

    if (error instanceof HttpError) {
      this.handleHttpError(error, request, response);
      return;
    }

    if (isMalformedJsonError(error)) {
      this.handleMalformedJsonError(request, response);
      return;
    }

    this.handleOtherError(error, request, response);
  }

  private handleValidationError(error: ValidationError, request: Request, response: Response): void {
    this.logger.warn(error.message, {
      statusCode: error.httpStatusCode,
      method: request.method,
      path: request.originalUrl,
      detail: error.detail,
      details: error.details,
    });

    response
      .status(error.httpStatusCode)
      .json(createValidationErrorResponse(error.message, error.details));
  }

  private handleHttpError(error: HttpError, request: Request, response: Response): void {
    if (error.httpStatusCode >= StatusCodes.INTERNAL_SERVER_ERROR) {
      this.logger.error(`[${error.detail ?? DEFAULT_HTTP_ERROR_DETAIL}] ${error.message}`, error);
    } else {
      this.logger.warn(error.message, {
        statusCode: error.httpStatusCode,
        method: request.method,
        path: request.originalUrl,
        detail: error.detail,
      });
    }

    response.status(error.httpStatusCode).json(createErrorResponse(error.message));
  }

  private handleMalformedJsonError(request: Request, response: Response): void {
    this.logger.warn(INVALID_JSON_ERROR_MESSAGE, {
      statusCode: StatusCodes.BAD_REQUEST,
      method: request.method,
      path: request.originalUrl,
    });

    response.status(StatusCodes.BAD_REQUEST).json(createErrorResponse(INVALID_JSON_ERROR_MESSAGE));
  }

  private handleOtherError(error: Error, request: Request, response: Response): void {
    this.logger.error(`Необработанная ошибка сервера (${request.method} ${request.originalUrl})`, error);
    response.status(StatusCodes.INTERNAL_SERVER_ERROR).json(createErrorResponse(INTERNAL_SERVER_ERROR_MESSAGE));
  }
}
