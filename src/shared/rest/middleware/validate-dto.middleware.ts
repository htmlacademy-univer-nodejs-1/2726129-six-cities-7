import { plainToInstance } from 'class-transformer';
import type { ClassConstructor } from 'class-transformer';
import { validate } from 'class-validator';
import type { ValidationError as ClassValidationError } from 'class-validator';
import type { NextFunction, Request, Response } from 'express';
import { ValidationError } from '../validation-error.js';
import type { ValidationErrorDetail } from '../validation-error.js';
import type { Middleware } from './middleware.js';

const MIDDLEWARE_NAME = 'ValidateDtoMiddleware';
const VALIDATION_ERROR_MESSAGE = 'Ошибка валидации данных запроса.';
const INVALID_BODY_ERROR_MESSAGE = 'Тело запроса должно быть JSON-объектом.';
const EMPTY_BODY_ERROR_MESSAGE = 'Необходимо передать хотя бы одно поле для обновления.';
const ROOT_PROPERTY_NAME = 'body';
const PROPERTY_SEPARATOR = '.';
const SENSITIVE_FIELDS = new Set(['password']);

function isPlainRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function formatValidationValue(value: unknown, propertyName: string): string | undefined {
  if (value === undefined || SENSITIVE_FIELDS.has(propertyName)) {
    return undefined;
  }

  if (typeof value === 'string') {
    return value;
  }

  if (typeof value === 'number' || typeof value === 'boolean' || value === null) {
    return String(value);
  }

  try {
    return JSON.stringify(value);
  } catch {
    return undefined;
  }
}

function collectValidationErrors(
  errors: ClassValidationError[],
  parentPath = '',
): ValidationErrorDetail[] {
  const details: ValidationErrorDetail[] = [];

  for (const error of errors) {
    const propertyPath = parentPath
      ? `${parentPath}${PROPERTY_SEPARATOR}${error.property}`
      : error.property;

    if (error.constraints) {
      const formattedValue = formatValidationValue(error.value, error.property);
      const uniqueMessages = Array.from(new Set(Object.values(error.constraints)));
      details.push({
        property: propertyPath,
        ...(formattedValue !== undefined ? { value: formattedValue } : {}),
        messages: uniqueMessages,
      });
    }

    if (!error.constraints?.isObject && error.children && error.children.length > 0) {
      details.push(...collectValidationErrors(error.children, propertyPath));
    }
  }

  return details;
}

function hasDefinedProperties(dtoInstance: object): boolean {
  return Object.values(dtoInstance).some((value) => value !== undefined);
}

export class ValidateDtoMiddleware implements Middleware {
  constructor(
    private readonly dtoConstructor: ClassConstructor<object>,
    private readonly requireNonEmpty = false,
  ) {}

  public async execute(request: Request, _response: Response, next: NextFunction): Promise<void> {
    if (!isPlainRecord(request.body)) {
      throw new ValidationError(
        VALIDATION_ERROR_MESSAGE,
        [{ property: ROOT_PROPERTY_NAME, messages: [INVALID_BODY_ERROR_MESSAGE] }],
        MIDDLEWARE_NAME,
      );
    }

    const dtoInstance = plainToInstance(this.dtoConstructor, request.body);
    const errors = await validate(dtoInstance, {
      whitelist: true,
      forbidUnknownValues: true,
    });

    if (errors.length > 0) {
      throw new ValidationError(
        VALIDATION_ERROR_MESSAGE,
        collectValidationErrors(errors),
        MIDDLEWARE_NAME,
      );
    }

    if (this.requireNonEmpty && !hasDefinedProperties(dtoInstance)) {
      throw new ValidationError(
        VALIDATION_ERROR_MESSAGE,
        [{ property: ROOT_PROPERTY_NAME, messages: [EMPTY_BODY_ERROR_MESSAGE] }],
        MIDDLEWARE_NAME,
      );
    }

    request.body = dtoInstance;
    next();
  }
}
