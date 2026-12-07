import { Schema } from 'mongoose';
import type { Types } from 'mongoose';
import { StaticRoute } from '../../shared/rest/static-route.js';
import { AccountType } from '../../types/user.js';
import type { User } from '../../types/user.js';

export const DEFAULT_AVATAR = `${StaticRoute.Static}/default-avatar.jpg`;
export const USER_MODEL_NAME = 'User';

export type UserRecord = User & {
  _id: Types.ObjectId;
  createdAt: Date;
  updatedAt: Date;
};

export type StoredUser = UserRecord & { passwordHash: string };

export const USER_SCHEMA = new Schema<StoredUser>({
  name: { type: String, required: true },
  email: { type: String, required: true, unique: true, trim: true, lowercase: true },
  avatar: { type: String, required: true, default: DEFAULT_AVATAR },
  accountType: { type: String, enum: Object.values(AccountType), required: true },
  passwordHash: { type: String, required: true, select: false },
}, { collection: 'users', timestamps: true });
