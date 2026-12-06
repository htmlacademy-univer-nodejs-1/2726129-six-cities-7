import { randomBytes, scrypt } from 'node:crypto';
import { promisify } from 'node:util';
import { inject, injectable } from 'inversify';
import mongoose from 'mongoose';
import type { Model } from 'mongoose';
import { COMPONENT } from '../../shared/components.js';
import type { User, UserRegistration } from '../../types/user.js';
import type { StoredUser, UserRecord } from './user-model.js';
import type { UserService } from './user-service.js';

const PASSWORD_SALT_BYTES = 16;
const PASSWORD_HASH_BYTES = 64;
const IMPORT_PASSWORD_BYTES = 32;
const DUPLICATE_KEY_CODE = 11000;
const deriveKey = promisify<string, string, number, Buffer>(scrypt);

async function hashPassword(password: string): Promise<string> {
  const salt = randomBytes(PASSWORD_SALT_BYTES).toString('hex');
  const hash = await deriveKey(password, salt, PASSWORD_HASH_BYTES);
  return `${salt}:${hash.toString('hex')}`;
}

@injectable()
export class MongoUserService implements UserService {
  constructor(@inject(COMPONENT.UserModel) private readonly model: Model<StoredUser>) {}

  public async findById(id: string): Promise<UserRecord | null> {
    return this.model.findById(id).lean<UserRecord>().exec();
  }

  public async findByEmail(email: string): Promise<UserRecord | null> {
    return this.model.findOne({ email }).lean<UserRecord>().exec();
  }

  public async create({ password, ...user }: UserRegistration): Promise<UserRecord> {
    await this.model.init();
    const passwordHash = await hashPassword(password);
    const { _id, name, email, avatar, accountType, createdAt, updatedAt } = await this.model.create({ ...user, passwordHash });
    return { _id, name, email, avatar, accountType, createdAt, updatedAt };
  }

  public async findOrCreate(author: User): Promise<UserRecord> {
    const existing = await this.findByEmail(author.email);
    if (existing) {
      return existing;
    }

    try {
      return await this.create({ ...author, password: randomBytes(IMPORT_PASSWORD_BYTES).toString('hex') });
    } catch (error) {
      if (error instanceof mongoose.mongo.MongoServerError && error.code === DUPLICATE_KEY_CODE) {
        const created = await this.findByEmail(author.email);
        if (created) {
          return created;
        }
      }

      throw error;
    }
  }
}
