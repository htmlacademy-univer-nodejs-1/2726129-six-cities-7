import type { DocumentExists } from '../../shared/database/document-exists.js';
import type { User } from '../../types/user.js';
import type { CreateUserDto } from './dto/create-user.dto.js';
import type { LoginUserDto } from './dto/login-user.dto.js';
import type { UpdateUserDto } from './dto/update-user.dto.js';
import type { UserRecord } from './user-model.js';

export interface UserService extends DocumentExists {
  findById(userId: string): Promise<UserRecord | null>;
  findByEmail(email: string): Promise<UserRecord | null>;
  create(userData: CreateUserDto): Promise<UserRecord>;
  findOrCreate(author: User): Promise<UserRecord>;
  updateById(userId: string, userData: UpdateUserDto): Promise<UserRecord | null>;
  verifyCredentials(credentials: LoginUserDto): Promise<UserRecord | null>;
}
