import convict from 'convict';
import type { Schema } from 'convict';
import validatorFormats from 'convict-format-with-validator';
import type { Config } from './config.js';

const PORT_FORMAT = 'tcp-port';
const PORT_PATTERN = /^\d+$/u;
const PORT_LIMITS = { min: 1, max: 65_535 } as const;

export const CONFIG_SCHEMA: Schema<Config> = {
  port: {
    doc: 'Порт приложения.',
    format: PORT_FORMAT,
    default: null,
    env: 'PORT',
  },
  databaseHost: {
    doc: 'IP-адрес сервера базы данных (DB_HOST).',
    format: 'ipaddress',
    default: '',
    env: 'DB_HOST',
    sensitive: true,
  },
  databaseUri: {
    doc: 'Строка подключения к MongoDB (DB_URI).',
    format: createNonEmptyStringValidator('В DB_URI должна быть указана непустая строка подключения к MongoDB.'),
    default: null,
    env: 'DB_URI',
    sensitive: true,
  },
  salt: {
    doc: 'Соль для хеширования.',
    format: createNonEmptyStringValidator('В SALT должна быть указана непустая строка.'),
    default: null,
    env: 'SALT',
    sensitive: true,
  },
  jwtSecret: {
    doc: 'Секретный ключ для подписи JWT-токенов (JWT_SECRET).',
    format: createNonEmptyStringValidator('В JWT_SECRET должна быть указана непустая строка.'),
    default: null,
    env: 'JWT_SECRET',
    sensitive: true,
  },
  uploadDirectory: {
    doc: 'Директория для хранения загружаемых файлов (UPLOAD_DIRECTORY).',
    format: createNonEmptyStringValidator('В UPLOAD_DIRECTORY должен быть указан путь к директории загрузки файлов.'),
    default: null,
    env: 'UPLOAD_DIRECTORY',
  },
};

function createNonEmptyStringValidator(errorMessage: string): (value: unknown) => void {
  return (value: unknown): void => {
    if (typeof value !== 'string' || value.trim().length === 0) {
      throw new Error(errorMessage);
    }
  };
}

function validatePort(value: unknown): void {
  const { min, max } = PORT_LIMITS;

  if (typeof value !== 'number' || !Number.isInteger(value) || value < min || value > max) {
    throw new Error(`PORT должен быть целым числом от ${min} до ${max}.`);
  }
}

convict.addFormat({
  name: PORT_FORMAT,
  validate: validatePort,
  coerce: (value: string) => PORT_PATTERN.test(value) ? Number(value) : Number.NaN,
});
convict.addFormat(validatorFormats.ipaddress);
