import { Schema } from 'mongoose';
import type { Types } from 'mongoose';
import { SortType } from '../../types/sort-type.js';
import { OFFER_MODEL_NAME } from '../offer/offer-model.js';
import { USER_MODEL_NAME } from '../user/user-model.js';

export const FAVORITE_MODEL_NAME = 'Favorite';

export type StoredFavorite = {
  _id: Types.ObjectId;
  user: Types.ObjectId;
  offer: Types.ObjectId;
  createdAt: Date;
  updatedAt: Date;
};

export const FAVORITE_SCHEMA = new Schema<StoredFavorite>({
  user: { type: Schema.Types.ObjectId, ref: USER_MODEL_NAME, required: true },
  offer: { type: Schema.Types.ObjectId, ref: OFFER_MODEL_NAME, required: true, index: true },
}, { collection: 'favorites', timestamps: true });

FAVORITE_SCHEMA.index({ user: SortType.Up, offer: SortType.Up }, { unique: true });
