import { StatusCodes } from 'http-status-codes';
import { inject, injectable } from 'inversify';
import { SignJWT, jwtVerify } from 'jose';
import type { JWTPayload } from 'jose';
import { nanoid } from 'nanoid';
import { COMPONENT } from '../../shared/components.js';
import type { Config } from '../../shared/config/config.js';
import type { Logger } from '../../shared/logger/logger.js';
import { HttpError } from '../../shared/rest/http-error.js';
import { isValidObjectId } from '../../shared/rest/middleware/validate-object-id.middleware.js';
import type { LoginUserDto } from '../user/dto/login-user.dto.js';
import type { UserRecord } from '../user/user-model.js';
import type { UserService } from '../user/user-service.js';
import { AuthErrorMessage, AuthSetting } from './auth-constant.js';
import type { AuthService } from './auth-service.js';
import type { TokenPayload } from './token-payload.js';

const SERVICE_NAME = 'JwtAuthService';

type ValidJwtPayload = JWTPayload & {
  id: string;
  email: string;
  name: string;
  jti: string;
  exp: number;
};

function isNonEmptyString(value: unknown): value is string {
  return typeof value === 'string' && value.length > 0;
}

function isValidJwtPayload(payload: JWTPayload): payload is ValidJwtPayload {
  return isValidObjectId(payload.id)
    && isNonEmptyString(payload.email)
    && isNonEmptyString(payload.name)
    && isNonEmptyString(payload.jti)
    && typeof payload.exp === 'number'
    && Number.isFinite(payload.exp);
}

function createInvalidTokenError(): HttpError {
  return new HttpError(StatusCodes.UNAUTHORIZED, AuthErrorMessage.InvalidToken, SERVICE_NAME);
}

@injectable()
export class JwtAuthService implements AuthService {
  private readonly secretKey: Uint8Array;
  private readonly revokedTokens = new Map<string, number>();

  constructor(
    @inject(COMPONENT.Logger) private readonly logger: Logger,
    @inject(COMPONENT.Config) config: Config,
    @inject(COMPONENT.UserService) private readonly userService: UserService,
  ) {
    this.secretKey = new TextEncoder().encode(config.jwtSecret);
  }

  public async authenticate(user: UserRecord): Promise<string> {
    const userId = user._id.toString();
    const token = await new SignJWT({ id: userId, email: user.email, name: user.name })
      .setProtectedHeader({ alg: AuthSetting.Algorithm })
      .setJti(nanoid())
      .setIssuedAt()
      .setExpirationTime(AuthSetting.ExpirationTime)
      .sign(this.secretKey);

    this.logger.info('Выдан токен авторизации', { userId });
    return token;
  }

  public async verify(credentials: LoginUserDto): Promise<UserRecord> {
    const user = await this.userService.verifyCredentials(credentials);
    if (!user) {
      throw new HttpError(StatusCodes.UNAUTHORIZED, AuthErrorMessage.InvalidCredentials, SERVICE_NAME);
    }

    return user;
  }

  public async verifyToken(token: string): Promise<TokenPayload> {
    let payload: JWTPayload;
    try {
      ({ payload } = await jwtVerify(token, this.secretKey, { algorithms: [AuthSetting.Algorithm] }));
    } catch {
      throw createInvalidTokenError();
    }

    if (!isValidJwtPayload(payload)) {
      throw createInvalidTokenError();
    }

    this.pruneExpiredRevokedTokens();
    if (this.revokedTokens.has(payload.jti)) {
      throw createInvalidTokenError();
    }

    return {
      id: payload.id,
      email: payload.email,
      name: payload.name,
      tokenId: payload.jti,
      expiresAt: payload.exp * AuthSetting.MillisecondsInSecond,
    };
  }

  public revokeToken(tokenPayload: TokenPayload): void {
    this.pruneExpiredRevokedTokens();
    if (tokenPayload.expiresAt > Date.now()) {
      this.revokedTokens.set(tokenPayload.tokenId, tokenPayload.expiresAt);
    }
  }

  private pruneExpiredRevokedTokens(): void {
    const now = Date.now();
    for (const [tokenId, expiresAt] of this.revokedTokens) {
      if (expiresAt <= now) {
        this.revokedTokens.delete(tokenId);
      }
    }
  }
}
