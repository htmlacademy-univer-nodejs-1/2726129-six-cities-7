import { inject, injectable } from 'inversify';
import { COMPONENT } from '../shared/components.js';
import type { Config } from '../shared/config/config.js';
import type { Logger } from '../shared/logger/logger.js';

@injectable()
export class Application {
  constructor(
    @inject(COMPONENT.Logger) private readonly logger: Logger,
    @inject(COMPONENT.Config) private readonly config: Config,
  ) {}

  public init(): void {
    this.logger.info('Приложение инициализировано', { port: this.config.port });
  }
}
