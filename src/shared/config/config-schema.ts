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
  salt: {
    doc: 'Соль для хеширования.',
    format: validateSalt,
    default: null,
    env: 'SALT',
    sensitive: true,
  },
};

function validatePort(value: unknown): void {
  const { min, max } = PORT_LIMITS;

  if (typeof value !== 'number' || !Number.isInteger(value) || value < min || value > max) {
    throw new Error(`PORT должен быть целым числом от ${min} до ${max}.`);
  }
}

function validateSalt(value: unknown): void {
  if (typeof value !== 'string' || value.trim().length === 0) {
    throw new Error('В SALT должна быть указана непустая строка.');
  }
}

convict.addFormat({
  name: PORT_FORMAT,
  validate: validatePort,
  coerce: (value: string) => PORT_PATTERN.test(value) ? Number(value) : Number.NaN,
});
convict.addFormat(validatorFormats.ipaddress);
