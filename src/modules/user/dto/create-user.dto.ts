import type { AccountType } from '../../../types/user.js';

export class CreateUserDto {
  public name!: string;
  public email!: string;
  public avatar?: string;
  public password!: string;
  public accountType!: AccountType;
}
