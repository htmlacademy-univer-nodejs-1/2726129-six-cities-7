import { formatOfferRow } from './offer-tsv.js';
import { City, INITIAL_COMMENT_COUNT, OFFER_LIMITS } from './types/offer.js';
import type { Coordinates, Offer } from './types/offer.js';

export type OfferTemplate = Pick<Offer,
  'title' | 'description' | 'city' | 'previewImage' | 'images' | 'housingType' | 'amenities' | 'author'>;

const PUBLICATION_PERIOD_MS = 30 * 24 * 60 * 60 * 1000;
const FLAG_PROBABILITY = 0.5;
const RATING_MULTIPLIER = 10;
const CITY_COORDINATES: Readonly<Record<City, Coordinates>> = {
  [City.Paris]: { latitude: 48.85661, longitude: 2.351499 },
  [City.Cologne]: { latitude: 50.938361, longitude: 6.959974 },
  [City.Brussels]: { latitude: 50.846557, longitude: 4.351697 },
  [City.Amsterdam]: { latitude: 52.370216, longitude: 4.895168 },
  [City.Hamburg]: { latitude: 53.550341, longitude: 10.000654 },
  [City.Dusseldorf]: { latitude: 51.225402, longitude: 6.776314 },
};

function getRandomInteger(min: number, max: number): number {
  return min + Math.floor(Math.random() * (max - min + 1));
}

function getRandomItem<T>(items: readonly T[]): T {
  return items[getRandomInteger(0, items.length - 1)];
}

export function createRandomOffer(template: OfferTemplate, timestamp: number): Offer {
  const { rating, roomCount, guestCount, price } = OFFER_LIMITS;

  return {
    ...template,
    publicationDate: new Date(timestamp - getRandomInteger(0, PUBLICATION_PERIOD_MS)),
    isPremium: Math.random() < FLAG_PROBABILITY,
    isFavorite: Math.random() < FLAG_PROBABILITY,
    rating: getRandomInteger(rating.min * RATING_MULTIPLIER, rating.max * RATING_MULTIPLIER) / RATING_MULTIPLIER,
    roomCount: getRandomInteger(roomCount.min, roomCount.max),
    guestCount: getRandomInteger(guestCount.min, guestCount.max),
    price: getRandomInteger(price.min, price.max),
    commentCount: INITIAL_COMMENT_COUNT,
    coordinates: CITY_COORDINATES[template.city],
  };
}

export function* generateOfferRows(templates: readonly OfferTemplate[], count: number): Generator<string> {
  const timestamp = Date.now();

  for (let index = 0; index < count; index++) {
    const offer = createRandomOffer(getRandomItem(templates), timestamp);
    yield `${formatOfferRow(offer)}\n`;
  }
}
