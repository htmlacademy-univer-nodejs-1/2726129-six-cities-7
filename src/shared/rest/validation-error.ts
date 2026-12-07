import { StatusCodes } from 'http-status-codes';
import { HttpError } from './http-error.js';

export type ValidationErrorDetail = {
  property: string;
  value?: string;
  messages: string[];
};

export function isValueProvided(_object: unknown, value: unknown): boolean {
  return value !== undefined;
}

export class ValidationError extends HttpError {
  public readonly details: ValidationErrorDetail[];

  constructor(message: string, details: ValidationErrorDetail[], detail?: string) {
    super(StatusCodes.BAD_REQUEST, message, detail);
    this.details = details;
  }
}
