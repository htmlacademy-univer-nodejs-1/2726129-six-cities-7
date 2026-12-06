import type { AccountType } from '../../../types/user.js';

export class UpdateUserDto {
  public name?: string;
  public avatar?: string;
  public accountType?: AccountType;
}
