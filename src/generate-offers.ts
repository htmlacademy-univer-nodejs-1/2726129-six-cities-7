import { createWriteStream } from 'node:fs';
import { lstat, mkdtemp, rename, rm } from 'node:fs/promises';
import { dirname, join } from 'node:path';
import { pipeline } from 'node:stream/promises';
import axios from 'axios';
import chalk from 'chalk';
import { getErrorMessage } from './error-message.js';
import { createRandomOffer, generateOfferRows } from './offer-generator.js';
import type { OfferTemplate } from './offer-generator.js';
import { formatOfferRow, parseOfferRow, TSV_FORMAT } from './offer-tsv.js';
import { Amenity, City, HousingType } from './types/offer.js';
import { AccountType } from './types/user.js';
import type { User } from './types/user.js';

const OFFER_COUNT_PATTERN = /^\d+$/u;
const TSV_CONTROL_CHARACTER_PATTERN = /[\t\r\n]/u;
const REQUEST_TIMEOUT_MS = 10_000;
const MISSING_FILE_ERROR_CODE = 'ENOENT';
const TEMP_DIRECTORY_PREFIX = '.six-cities-';
const TEMP_FILE_NAME = 'offers.tsv';
const CITIES = new Set<unknown>(Object.values(City));
const HOUSING_TYPES = new Set<unknown>(Object.values(HousingType));
const AMENITIES = new Set<unknown>(Object.values(Amenity));
const ACCOUNT_TYPES = new Set<unknown>(Object.values(AccountType));

function parseOfferCount(value: string): number {
  const count = Number(value);

  if (!OFFER_COUNT_PATTERN.test(value) || !Number.isSafeInteger(count) || count < 1) {
    throw new Error('Количество предложений должно быть положительным целым числом.');
  }

  return count;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function isTsvText(value: unknown): value is string {
  return typeof value === 'string' && !TSV_CONTROL_CHARACTER_PATTERN.test(value);
}

function isTsvListItem(value: unknown): value is string {
  return isTsvText(value) && !value.includes(TSV_FORMAT.listSeparator);
}

function isAuthor(value: unknown): value is User {
  return isRecord(value)
    && isTsvText(value.name)
    && isTsvText(value.email)
    && (value.avatar === undefined || isTsvText(value.avatar))
    && ACCOUNT_TYPES.has(value.accountType);
}

function isOfferTemplate(value: unknown): value is OfferTemplate {
  return isRecord(value)
    && isTsvText(value.title)
    && isTsvText(value.description)
    && CITIES.has(value.city)
    && isTsvText(value.previewImage)
    && Array.isArray(value.images)
    && value.images.every(isTsvListItem)
    && HOUSING_TYPES.has(value.housingType)
    && Array.isArray(value.amenities)
    && value.amenities.every((amenity: unknown) => AMENITIES.has(amenity))
    && isAuthor(value.author);
}

function parseOfferTemplate(value: unknown, index: number): OfferTemplate {
  try {
    if (!isOfferTemplate(value)) {
      throw new Error('Некорректная структура предложения.');
    }

    return parseOfferRow(formatOfferRow(createRandomOffer(value, Date.now())));
  } catch (error) {
    throw new Error(`Заготовка предложения № ${index + 1}: ${getErrorMessage(error)}`, { cause: error });
  }
}

async function fetchOfferTemplates(serverUrl: string): Promise<OfferTemplate[]> {
  const source = new URL(serverUrl);

  if (source.protocol !== 'http:' && source.protocol !== 'https:') {
    throw new Error('Для URL источника данных требуется HTTP или HTTPS.');
  }

  const { data } = await axios.get<unknown>(source.href, { timeout: REQUEST_TIMEOUT_MS });

  if (!Array.isArray(data) || data.length === 0) {
    throw new Error('Сервер должен вернуть непустой массив заготовок предложений.');
  }

  return data.map(parseOfferTemplate);
}

async function getDestinationMode(filePath: string): Promise<number | undefined> {
  try {
    const destination = await lstat(filePath);

    if (!destination.isFile()) {
      throw new Error(`Путь назначения должен указывать на обычный файл: ${filePath}`);
    }

    return destination.mode;
  } catch (error) {
    if (error instanceof Error && 'code' in error && error.code === MISSING_FILE_ERROR_CODE) {
      return undefined;
    }

    throw error;
  }
}

async function writeOfferFile(filePath: string, rows: Iterable<string>): Promise<void> {
  const mode = await getDestinationMode(filePath);
  const temporaryDirectory = await mkdtemp(join(dirname(filePath), TEMP_DIRECTORY_PREFIX));
  const temporaryFile = join(temporaryDirectory, TEMP_FILE_NAME);

  try {
    await pipeline(rows, createWriteStream(temporaryFile, { mode }));
    await rename(temporaryFile, filePath);
  } finally {
    await rm(temporaryDirectory, { recursive: true, force: true });
  }
}

export async function* generateOffers(countArgument: string, filePath: string, serverUrl: string): AsyncGenerator<string> {
  const count = parseOfferCount(countArgument);
  const templates = await fetchOfferTemplates(serverUrl);

  await writeOfferFile(filePath, generateOfferRows(templates, count));
  yield chalk.green(`Сгенерировано предложений: ${count}. Файл: ${filePath}`);
}
