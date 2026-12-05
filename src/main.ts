import 'reflect-metadata';
import { createApplicationContainer } from './app/application-container.js';
import { Application } from './app/application.js';
import { getErrorMessage } from './error-message.js';
import { COMPONENT } from './shared/components.js';
import type { Logger } from './shared/logger/logger.js';

const PRETTY_LOGS_FLAG = '--pretty';
const FAILURE_EXIT_CODE = 1;

let logger: Logger | undefined;

try {
  const container = createApplicationContainer(process.argv.includes(PRETTY_LOGS_FLAG));
  logger = container.get<Logger>(COMPONENT.Logger);
  container.get(Application).init();
} catch (error) {
  process.exitCode = FAILURE_EXIT_CODE;
  const message = `Не удалось запустить приложение: ${getErrorMessage(error)}`;

  if (logger) {
    logger.error(message);
  } else {
    process.stderr.write(`${message}\n`);
  }
}
