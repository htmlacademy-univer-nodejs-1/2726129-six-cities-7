import convict from 'convict';
import { config as loadDotenv } from 'dotenv';
import { injectable } from 'inversify';
import { CONFIG_SCHEMA } from './config-schema.js';
import type { Config } from './config.js';

const DEFAULT_ENV_PATH = 'config/.env';
const MISSING_FILE_ERROR_CODE = 'ENOENT';

function isMissingFile(error: Error): boolean {
  return 'code' in error && error.code === MISSING_FILE_ERROR_CODE;
}

function loadEnvironment(): void {
  const customPath = process.env.DOTENV_CONFIG_PATH;
  const path = customPath ?? DEFAULT_ENV_PATH;
  const { error } = loadDotenv({ path, quiet: true });

  if (error && (customPath !== undefined || !isMissingFile(error))) {
    throw new Error(`Не удалось прочитать файл окружения «${path}»: ${error.message}`, { cause: error });
  }
}

@injectable()
export class ConvictConfig implements Config {
  public readonly port: number;
  public readonly databaseHost: string;
  public readonly salt: string;

  constructor() {
    loadEnvironment();
    const config = convict(CONFIG_SCHEMA).validate({ allowed: 'strict' });

    this.port = config.get('port');
    this.databaseHost = config.get('databaseHost');
    this.salt = config.get('salt');
  }
}
