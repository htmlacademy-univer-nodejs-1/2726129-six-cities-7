import type { User, UserRegistration } from '../../types/user.js';
import type { UserRecord } from './user-model.js';

export interface UserService {
  findById(id: string): Promise<UserRecord | null>;
  findByEmail(email: string): Promise<UserRecord | null>;
  create(user: UserRegistration): Promise<UserRecord>;
  findOrCreate(author: User): Promise<UserRecord>;
}
