import { Container } from 'inversify';
import type { LoggerOptions } from 'pino';
import { COMPONENT } from '../shared/components.js';
import type { Config } from '../shared/config/config.js';
import { ConvictConfig } from '../shared/config/convict-config.js';
import type { Logger } from '../shared/logger/logger.js';
import { PinoLogger } from '../shared/logger/pino-logger.js';
import { Application } from './application.js';

const PRETTY_TRANSPORT = {
  target: 'pino-pretty',
  options: { translateTime: 'SYS:standard' },
};

export function createApplicationContainer(isPretty: boolean): Container {
  const options: LoggerOptions = isPretty ? { transport: PRETTY_TRANSPORT } : {};
  const container = new Container({ defaultScope: 'Singleton' });

  container.bind<LoggerOptions>(COMPONENT.LoggerOptions).toConstantValue(options);
  container.bind<Logger>(COMPONENT.Logger).to(PinoLogger);
  container.bind<Config>(COMPONENT.Config).to(ConvictConfig);
  container.bind(Application).toSelf();

  return container;
}
