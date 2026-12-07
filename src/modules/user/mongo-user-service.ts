import { randomBytes, scrypt, timingSafeEqual } from 'node:crypto';
import { promisify } from 'node:util';
import { inject, injectable } from 'inversify';
import mongoose from 'mongoose';
import type { Model } from 'mongoose';
import { COMPONENT } from '../../shared/components.js';
import { MongoErrorCode } from '../../shared/database/mongo-error-code.js';
import type { User } from '../../types/user.js';
import type { CreateUserDto } from './dto/create-user.dto.js';
import type { LoginUserDto } from './dto/login-user.dto.js';
import type { UpdateUserDto } from './dto/update-user.dto.js';
import { DEFAULT_AVATAR } from './user-model.js';
import type { StoredUser, UserRecord } from './user-model.js';
import type { UserService } from './user-service.js';

const PASSWORD_SALT_BYTES = 16;
const PASSWORD_HASH_BYTES = 64;
const IMPORT_PASSWORD_BYTES = 32;
const PASSWORD_HASH_SEPARATOR = ':';
const PASSWORD_HASH_PARTS_COUNT = 2;
const PASSWORD_HASH_SELECT = '+passwordHash';
const HEX_ENCODING = 'hex';
const deriveKey = promisify<string, string, number, Buffer>(scrypt);

function normalizeEmail(email: string): string {
  return email.trim().toLowerCase();
}

async function hashPassword(password: string): Promise<string> {
  const salt = randomBytes(PASSWORD_SALT_BYTES).toString(HEX_ENCODING);
  const hash = await deriveKey(password, salt, PASSWORD_HASH_BYTES);
  return `${salt}${PASSWORD_HASH_SEPARATOR}${hash.toString(HEX_ENCODING)}`;
}

async function verifyPassword(password: string, passwordHash: string): Promise<boolean> {
  const parts = passwordHash.split(PASSWORD_HASH_SEPARATOR);
  if (parts.length !== PASSWORD_HASH_PARTS_COUNT) {
    return false;
  }

  const [salt, storedHash] = parts;
  if (!salt || !storedHash) {
    return false;
  }

  const storedBuffer = Buffer.from(storedHash, HEX_ENCODING);
  const derivedBuffer = await deriveKey(password, salt, PASSWORD_HASH_BYTES);
  if (storedBuffer.length !== derivedBuffer.length) {
    return false;
  }

  return timingSafeEqual(storedBuffer, derivedBuffer);
}

function extractUserRecord(user: UserRecord): UserRecord {
  const { _id, name, email, avatar, accountType, createdAt, updatedAt } = user;
  return { _id, name, email, avatar, accountType, createdAt, updatedAt };
}

function buildUserUpdatePayload(userData: UpdateUserDto): Partial<Pick<UserRecord, 'name' | 'avatar' | 'accountType'>> {
  const payload: Partial<Pick<UserRecord, 'name' | 'avatar' | 'accountType'>> = {};

  if (userData.name !== undefined) {
    payload.name = userData.name;
  }

  if (userData.avatar !== undefined) {
    payload.avatar = userData.avatar || DEFAULT_AVATAR;
  }

  if (userData.accountType !== undefined) {
    payload.accountType = userData.accountType;
  }

  return payload;
}

@injectable()
export class MongoUserService implements UserService {
  constructor(@inject(COMPONENT.UserModel) private readonly model: Model<StoredUser>) {}

  public async findById(userId: string): Promise<UserRecord | null> {
    return this.model.findById(userId).lean<UserRecord>().exec();
  }

  public async findByEmail(email: string): Promise<UserRecord | null> {
    return this.model.findOne({ email: normalizeEmail(email) }).lean<UserRecord>().exec();
  }

  public async create({ name, email, avatar, password, accountType }: CreateUserDto): Promise<UserRecord> {
    await this.model.init();
    const passwordHash = await hashPassword(password);
    const created = await this.model.create({
      name,
      email,
      avatar: avatar || DEFAULT_AVATAR,
      accountType,
      passwordHash,
    });
    return extractUserRecord(created);
  }

  public async findOrCreate(author: User): Promise<UserRecord> {
    const existing = await this.findByEmail(author.email);
    if (existing) {
      return existing;
    }

    try {
      return await this.create({
        ...author,
        password: randomBytes(IMPORT_PASSWORD_BYTES).toString(HEX_ENCODING),
      });
    } catch (error) {
      if (error instanceof mongoose.mongo.MongoServerError && error.code === MongoErrorCode.DuplicateKey) {
        const created = await this.findByEmail(author.email);
        if (created) {
          return created;
        }
      }

      throw error;
    }
  }

  public async updateById(userId: string, userData: UpdateUserDto): Promise<UserRecord | null> {
    const updatePayload = buildUserUpdatePayload(userData);
    return this.model.findByIdAndUpdate(userId, updatePayload, { new: true }).lean<UserRecord>().exec();
  }

  public async verifyCredentials({ email, password }: LoginUserDto): Promise<UserRecord | null> {
    const user = await this.model.findOne({ email: normalizeEmail(email) })
      .select(PASSWORD_HASH_SELECT)
      .lean<StoredUser>()
      .exec();

    if (!user || !(await verifyPassword(password, user.passwordHash))) {
      return null;
    }

    return extractUserRecord(user);
  }

  public async exists(userId: string): Promise<boolean> {
    return Boolean(await this.model.exists({ _id: userId }).exec());
  }
}
