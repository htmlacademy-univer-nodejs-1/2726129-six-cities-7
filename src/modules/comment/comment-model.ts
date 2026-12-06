import { Schema } from 'mongoose';
import type { Types } from 'mongoose';
import type { Comment } from '../../types/comment.js';
import { SortType } from '../../types/sort-type.js';
import { OFFER_MODEL_NAME } from '../offer/offer-model.js';
import { USER_MODEL_NAME } from '../user/user-model.js';
import type { UserRecord } from '../user/user-model.js';

export const COMMENT_MODEL_NAME = 'Comment';

export type StoredComment = Omit<Comment, 'author'> & {
  _id: Types.ObjectId;
  offer: Types.ObjectId;
  author: Types.ObjectId;
  createdAt: Date;
  updatedAt: Date;
};

export type PopulatedComment = Omit<StoredComment, 'author'> & {
  author: UserRecord;
};

export const COMMENT_SCHEMA = new Schema<StoredComment>({
  text: { type: String, required: true },
  publicationDate: { type: Date, required: true, default: Date.now },
  rating: { type: Number, required: true },
  offer: { type: Schema.Types.ObjectId, ref: OFFER_MODEL_NAME, required: true, index: true },
  author: { type: Schema.Types.ObjectId, ref: USER_MODEL_NAME, required: true },
}, { collection: 'comments', timestamps: true });

COMMENT_SCHEMA.index({ offer: SortType.Up, publicationDate: SortType.Down, _id: SortType.Down });
