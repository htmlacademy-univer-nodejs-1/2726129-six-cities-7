export enum AccountType {
  Regular = 'regular',
  Pro = 'pro',
}

export type UserRegistration = {
  name: string;
  email: string;
  avatar?: string;
  password: string;
  accountType: AccountType;
};

export type User = Omit<UserRegistration, 'password'>;
