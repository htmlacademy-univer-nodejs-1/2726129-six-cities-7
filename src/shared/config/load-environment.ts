import { config as loadDotenv } from 'dotenv';

const DEFAULT_ENV_PATH = 'config/.env';
const MISSING_FILE_ERROR_CODE = 'ENOENT';

function isMissingFile(error: Error): boolean {
  return 'code' in error && error.code === MISSING_FILE_ERROR_CODE;
}

export function loadEnvironment(): void {
  const customPath = process.env.DOTENV_CONFIG_PATH;
  const path = customPath ?? DEFAULT_ENV_PATH;
  const { error } = loadDotenv({ path, quiet: true });

  if (error && (customPath !== undefined || !isMissingFile(error))) {
    throw new Error(`Не удалось прочитать файл окружения «${path}»: ${error.message}`, { cause: error });
  }
}
