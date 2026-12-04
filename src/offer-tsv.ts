import { domainToASCII } from 'node:url';
import { Amenity, City, HousingType, INITIAL_COMMENT_COUNT, OFFER_LIMITS } from './types/offer.js';
import type { Offer } from './types/offer.js';
import { AccountType } from './types/user.js';
import type { User } from './types/user.js';

type Range = {
  min: number;
  max: number;
};

export const TSV_FORMAT = {
  columnCount: 20,
  fieldSeparator: '\t',
  listSeparator: '|',
} as const;

const LIMITS = {
  title: { min: 10, max: 100 },
  description: { min: 20, max: 1024 },
  imageCount: { min: 6, max: 6 },
  ...OFFER_LIMITS,
  authorName: { min: 1, max: 15 },
  latitude: { min: -90, max: 90 },
  longitude: { min: -180, max: 180 },
} as const;

const PUBLICATION_DATE_PATTERN = /^(\d{4}-\d{2}-\d{2})(?:T|$)/u;
const EMAIL_LOCAL_ATOM_PATTERN = /^[\p{L}\p{M}\p{N}!#$%&'*+/=?^_`{|}~-]+$/u;
const EMAIL_DOMAIN_PATTERN = /^[\p{L}\p{M}\p{N}.-]+$/u;
const DOMAIN_LABEL_PATTERN = /^[a-z\d](?:[a-z\d-]{0,61}[a-z\d])?$/iu;
const EMAIL_LOCAL_PART_BYTE_LIMIT = 64;
const EMAIL_BYTE_LIMIT = 254;
const URL_SCHEME_PATTERN = /^[a-z][a-z\d+.-]*:/iu;
const HTTP_LINK_PREFIX_PATTERN = /^(?:https?:)?\/\/[^/\\?#\s]/iu;
const INVALID_IMAGE_LINK_CHARACTER_PATTERN = /[\s\\]/u;
const IMAGE_BASE_URL = 'https://example.invalid/';
const IMAGE_LINK_ERROR_MESSAGE = 'Ожидается корректная ссылка на изображение.';
const AVATAR_PATTERN = /\.(?:jpg|png)$/iu;
const DECIMAL_PATTERN = /^[+-]?(?:\d+(?:[.,]\d+)?|[.,]\d+)$/u;
const EXCESS_RATING_PRECISION_PATTERN = /[.,]\d{2}/u;

const CITIES = Object.values(City);
const HOUSING_TYPES = Object.values(HousingType);
const AMENITIES = Object.values(Amenity);
const ACCOUNT_TYPES = Object.values(AccountType);

function checkRange(value: number, { min, max }: Range, field: string): void {
  if (value < min || value > max) {
    throw new Error(`${field}: допустимый диапазон от ${min} до ${max}.`);
  }
}

function parseText(value: string, range: Range, field: string): string {
  checkRange([...value].length, range, `Длина поля «${field}»`);
  return value;
}

function parseNumber(value: string, range: Range, field: string): number {
  if (!DECIMAL_PATTERN.test(value)) {
    throw new Error(`Поле «${field}»: ожидается число.`);
  }

  const number = Number(value.replace(',', '.'));
  checkRange(number, range, `Поле «${field}»`);
  return number;
}

function parseInteger(value: string, range: Range, field: string): number {
  const number = parseNumber(value, range, field);

  if (!Number.isInteger(number)) {
    throw new Error(`Поле «${field}»: ожидается целое число.`);
  }

  return number;
}

function parseRating(value: string): number {
  const rating = parseNumber(value, LIMITS.rating, 'рейтинг');

  if (EXCESS_RATING_PRECISION_PATTERN.test(value)) {
    throw new Error('Рейтинг должен содержать не более одной цифры после запятой.');
  }

  return rating;
}

function parseChoice<T extends string>(value: string, choices: readonly T[], field: string): T {
  const choice = choices.find((item) => item === value);

  if (choice === undefined) {
    throw new Error(`Поле «${field}»: допустимые значения — ${choices.join(', ')}.`);
  }

  return choice;
}

function parseBoolean(value: string, field: string): boolean {
  if (value !== 'true' && value !== 'false') {
    throw new Error(`Поле «${field}»: ожидается true или false.`);
  }

  return value === 'true';
}

function parseDate(value: string): Date {
  const calendarDate = value.match(PUBLICATION_DATE_PATTERN)?.[1];
  const date = new Date(value);

  if (!calendarDate || Number.isNaN(date.getTime()) || !new Date(calendarDate).toISOString().startsWith(calendarDate)) {
    throw new Error('Некорректная дата публикации предложения.');
  }

  return date;
}

function getImagePath(image: string): string {
  const isAbsolute = URL_SCHEME_PATTERN.test(image) || image.startsWith('//');

  if (
    !image
    || image.startsWith('?')
    || image.startsWith('#')
    || INVALID_IMAGE_LINK_CHARACTER_PATTERN.test(image)
    || (isAbsolute && !HTTP_LINK_PREFIX_PATTERN.test(image))
  ) {
    throw new Error(IMAGE_LINK_ERROR_MESSAGE);
  }

  try {
    return decodeURIComponent(new URL(image, IMAGE_BASE_URL).pathname);
  } catch (error) {
    throw new Error(IMAGE_LINK_ERROR_MESSAGE, { cause: error });
  }
}

function parseImage(value: string): string {
  const image = value.trim();
  getImagePath(image);
  return image;
}

function parseImages(value: string): string[] {
  const images = value.split(TSV_FORMAT.listSeparator);
  checkRange(images.length, LIMITS.imageCount, 'Количество фотографий');
  return images.map(parseImage);
}

function isValidEmail(email: string): boolean {
  const [localPart, domain, ...extraParts] = email.split('@');

  if (!domain || extraParts.length || !EMAIL_DOMAIN_PATTERN.test(domain)) {
    return false;
  }

  const asciiDomain = domainToASCII(domain);
  const labels = asciiDomain.split('.');

  return labels.length > 1
    && labels.every((label) => DOMAIN_LABEL_PATTERN.test(label))
    && localPart.split('.').every((atom) => EMAIL_LOCAL_ATOM_PATTERN.test(atom))
    && Buffer.byteLength(localPart) <= EMAIL_LOCAL_PART_BYTE_LIMIT
    && Buffer.byteLength(`${localPart}@${asciiDomain}`) <= EMAIL_BYTE_LIMIT;
}

function parseAuthor(name: string, email: string, avatar: string, accountType: string): User {
  if (!isValidEmail(email)) {
    throw new Error('Некорректный email автора предложения.');
  }

  if (avatar && !AVATAR_PATTERN.test(getImagePath(avatar))) {
    throw new Error('Аватар автора должен быть в формате .jpg или .png.');
  }

  return {
    name: parseText(name, LIMITS.authorName, 'имя автора'),
    email,
    avatar: avatar || undefined,
    accountType: parseChoice(accountType, ACCOUNT_TYPES, 'тип пользователя'),
  };
}

export function parseOfferRow(row: string): Offer {
  const fields = row.split(TSV_FORMAT.fieldSeparator).map((field) => field.trim());

  if (fields.length !== TSV_FORMAT.columnCount) {
    throw new Error(`Ожидалось ${TSV_FORMAT.columnCount} столбцов TSV, получено: ${fields.length}.`);
  }

  const [
    title, description, publicationDate, city, previewImage,
    images, isPremium, isFavorite, rating, housingType,
    roomCount, guestCount, price, amenities, authorName,
    authorEmail, authorAvatar, accountType, latitude, longitude,
  ] = fields;

  return {
    title: parseText(title, LIMITS.title, 'название'),
    description: parseText(description, LIMITS.description, 'описание'),
    publicationDate: parseDate(publicationDate),
    city: parseChoice(city, CITIES, 'город'),
    previewImage: parseImage(previewImage),
    images: parseImages(images),
    isPremium: parseBoolean(isPremium, 'премиум'),
    isFavorite: parseBoolean(isFavorite, 'избранное'),
    rating: parseRating(rating),
    housingType: parseChoice(housingType, HOUSING_TYPES, 'тип жилья'),
    roomCount: parseInteger(roomCount, LIMITS.roomCount, 'количество комнат'),
    guestCount: parseInteger(guestCount, LIMITS.guestCount, 'количество гостей'),
    price: parseNumber(price, LIMITS.price, 'стоимость аренды'),
    amenities: amenities.split(TSV_FORMAT.listSeparator)
      .map((amenity) => parseChoice(amenity.trim(), AMENITIES, 'удобства')),
    author: parseAuthor(authorName, authorEmail, authorAvatar, accountType),
    commentCount: INITIAL_COMMENT_COUNT,
    coordinates: {
      latitude: parseNumber(latitude, LIMITS.latitude, 'широта'),
      longitude: parseNumber(longitude, LIMITS.longitude, 'долгота'),
    },
  };
}

export function formatOfferRow(offer: Offer): string {
  const { author, coordinates } = offer;

  return [
    offer.title, offer.description, offer.publicationDate.toISOString(), offer.city, offer.previewImage,
    offer.images.join(TSV_FORMAT.listSeparator), offer.isPremium, offer.isFavorite, offer.rating, offer.housingType,
    offer.roomCount, offer.guestCount, offer.price, offer.amenities.join(TSV_FORMAT.listSeparator), author.name,
    author.email, author.avatar ?? '', author.accountType, coordinates.latitude, coordinates.longitude,
  ].join(TSV_FORMAT.fieldSeparator);
}
