#!/usr/bin/env node

import { readFile } from 'node:fs/promises';
import { pipeline } from 'node:stream/promises';
import chalk, { chalkStderr } from 'chalk';
import { getErrorMessage } from './error-message.js';
import { generateOffers } from './generate-offers.js';
import { importOffers } from './import-offers.js';

type Command = {
  argumentNames: readonly string[];
  description: string;
  execute: (...args: string[]) => Iterable<string> | AsyncIterable<string>;
};

const HELP_COMMAND = '--help';
const CLI_USAGE = 'npm run cli --';
const FAILURE_EXIT_CODE = 1;
const PROCESS_ARGUMENT_OFFSET = 2;
const BROKEN_PIPE_ERROR_CODE = 'EPIPE';
const PACKAGE_MANIFEST = new URL('../package.json', import.meta.url);
const COMMANDS = new Map<string, Command>([
  [HELP_COMMAND, {
    argumentNames: [],
    description: 'Показать справку по командам.',
    execute: getHelpLines,
  }],
  ['--version', {
    argumentNames: [],
    description: 'Показать версию приложения.',
    execute: getVersionLines,
  }],
  ['--import', {
    argumentNames: ['<filepath>'],
    description: 'Прочитать предложения из TSV-файла и вывести их в консоль.',
    execute: importOffers,
  }],
  ['--generate', {
    argumentNames: ['<n>', '<filepath>', '<url>'],
    description: 'Сгенерировать тестовые предложения и сохранить их в TSV-файл.',
    execute: generateOffers,
  }],
]);

function* getHelpLines(): Generator<string, void, undefined> {
  yield chalk.bold('Шесть городов — подготовка данных для REST API');
  yield chalk.dim(`Запуск: ${CLI_USAGE} <команда> [аргументы]`);

  for (const [name, { argumentNames, description }] of COMMANDS) {
    yield `  ${chalk.cyan([name, ...argumentNames].join(' '))}  ${description}`;
  }
}

async function* getVersionLines(): AsyncGenerator<string, void, undefined> {
  const manifest: unknown = JSON.parse(await readFile(PACKAGE_MANIFEST, 'utf8'));

  if (typeof manifest !== 'object' || manifest === null || !('version' in manifest) || typeof manifest.version !== 'string') {
    throw new Error('В package.json не указана версия приложения.');
  }

  yield chalk.green(manifest.version);
}

async function* runCli([name = HELP_COMMAND, ...args]: string[]): AsyncGenerator<string, void, undefined> {
  const command = COMMANDS.get(name);

  if (!command) {
    throw new Error(`Неизвестная команда: ${name}. Справка: ${CLI_USAGE} ${HELP_COMMAND}`);
  }

  if (args.length !== command.argumentNames.length || args.some((argument) => !argument.trim())) {
    throw new Error(`Использование: ${[CLI_USAGE, name, ...command.argumentNames].join(' ')}`);
  }

  for await (const line of command.execute(...args)) {
    yield `${line}\n`;
  }
}

function isBrokenPipe(error: unknown): boolean {
  return error instanceof Error && 'code' in error && error.code === BROKEN_PIPE_ERROR_CODE;
}

try {
  await pipeline(runCli(process.argv.slice(PROCESS_ARGUMENT_OFFSET)), process.stdout);
} catch (error) {
  if (!isBrokenPipe(error)) {
    process.exitCode = FAILURE_EXIT_CODE;

    try {
      const message = chalkStderr.red(`Ошибка: ${getErrorMessage(error)}`);
      await pipeline([`${message}\n`], process.stderr);
    } catch {
      // The failure exit code is already set if stderr is unavailable.
    }
  }
}
