import type { LoginUserDto } from '../user/dto/login-user.dto.js';
import type { UserRecord } from '../user/user-model.js';
import type { TokenPayload } from './token-payload.js';

export interface AuthService {
  authenticate(user: UserRecord): Promise<string>;
  verify(credentials: LoginUserDto): Promise<UserRecord>;
  verifyToken(token: string): Promise<TokenPayload>;
  revokeToken(tokenPayload: TokenPayload): void;
}
