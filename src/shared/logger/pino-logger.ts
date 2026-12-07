import { inject, injectable } from 'inversify';
import pino from 'pino';
import type { Logger as Pino, LoggerOptions } from 'pino';
import { COMPONENT } from '../components.js';
import type { Logger } from './logger.js';

@injectable()
export class PinoLogger implements Logger {
  private readonly logger: Pino;

  constructor(@inject(COMPONENT.LoggerOptions) options: LoggerOptions) {
    this.logger = pino(options);
  }

  public info(message: string, context?: Record<string, unknown>): void {
    this.logger.info(context ?? {}, message);
  }

  public warn(message: string, context?: Record<string, unknown>): void {
    this.logger.warn(context ?? {}, message);
  }

  public error(message: string, error?: unknown): void {
    if (error !== undefined) {
      this.logger.error({ err: error }, message);
      return;
    }

    this.logger.error(message);
  }
}
