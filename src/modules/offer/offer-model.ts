import { Schema } from 'mongoose';
import type { Types } from 'mongoose';
import { Amenity, City, HousingType, INITIAL_COMMENT_COUNT, INITIAL_RATING } from '../../types/offer.js';
import type { Coordinates, Offer } from '../../types/offer.js';
import { SortType } from '../../types/sort-type.js';
import { USER_MODEL_NAME } from '../user/user-model.js';
import type { UserRecord } from '../user/user-model.js';

export const OFFER_MODEL_NAME = 'Offer';

export type NewOffer = Omit<Offer, 'author' | 'commentCount'> & {
  author: Types.ObjectId;
  commentCount?: number;
};

export type StoredOffer = NewOffer & {
  _id: Types.ObjectId;
  commentCount: number;
  createdAt: Date;
  updatedAt: Date;
};

export type PopulatedOffer = Omit<StoredOffer, 'author'> & {
  author: UserRecord;
};

const COORDINATES_SCHEMA = new Schema<Coordinates>({
  latitude: { type: Number, required: true },
  longitude: { type: Number, required: true },
}, { _id: false });

export const OFFER_SCHEMA = new Schema<StoredOffer>({
  title: { type: String, required: true },
  description: { type: String, required: true },
  publicationDate: { type: Date, required: true, default: Date.now, index: true },
  city: { type: String, enum: Object.values(City), required: true },
  previewImage: { type: String, required: true },
  images: { type: [String], required: true },
  isPremium: { type: Boolean, required: true },
  isFavorite: { type: Boolean, required: true, default: false },
  rating: { type: Number, required: true, default: INITIAL_RATING },
  housingType: { type: String, enum: Object.values(HousingType), required: true },
  roomCount: { type: Number, required: true },
  guestCount: { type: Number, required: true },
  price: { type: Number, required: true },
  amenities: { type: [String], enum: Object.values(Amenity), required: true },
  author: { type: Schema.Types.ObjectId, ref: USER_MODEL_NAME, required: true },
  commentCount: { type: Number, required: true, default: INITIAL_COMMENT_COUNT },
  coordinates: { type: COORDINATES_SCHEMA, required: true },
}, { collection: 'offers', timestamps: true });

OFFER_SCHEMA.index({ city: SortType.Up, isPremium: SortType.Up, publicationDate: SortType.Down });
