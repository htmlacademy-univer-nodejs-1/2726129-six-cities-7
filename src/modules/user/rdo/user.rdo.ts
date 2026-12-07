import { Expose, Transform } from 'class-transformer';
import { extractEntityId } from '../../../shared/rest/transform-dto.js';
import type { AccountType } from '../../../types/user.js';

export class UserRdo {
  @Expose()
  @Transform(extractEntityId)
  public id!: string;

  @Expose()
  public name!: string;

  @Expose()
  public email!: string;

  @Expose()
  public avatar!: string;

  @Expose()
  public accountType!: AccountType;
}
