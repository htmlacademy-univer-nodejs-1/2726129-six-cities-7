import { IsEmail, IsEnum, IsString, Length, Matches, ValidateIf } from 'class-validator';
import { isValueProvided } from '../../../shared/rest/validation-error.js';
import { AccountType } from '../../../types/user.js';
import { AVATAR_FILE_PATTERN, UserValidationLimit, UserValidationMessage } from './user-validation.js';

export class CreateUserDto {
  @IsString({ message: UserValidationMessage.NameInvalidFormat })
  @Length(UserValidationLimit.NameMinLength, UserValidationLimit.NameMaxLength, {
    message: UserValidationMessage.NameLength,
  })
  public name!: string;

  @IsEmail({}, { message: UserValidationMessage.EmailInvalidFormat })
  public email!: string;

  @ValidateIf(isValueProvided)
  @IsString({ message: UserValidationMessage.AvatarInvalidFormat })
  @Matches(AVATAR_FILE_PATTERN, { message: UserValidationMessage.AvatarInvalidExtension })
  public avatar?: string;

  @IsString({ message: UserValidationMessage.PasswordInvalidFormat })
  @Length(UserValidationLimit.PasswordMinLength, UserValidationLimit.PasswordMaxLength, {
    message: UserValidationMessage.PasswordLength,
  })
  public password!: string;

  @IsEnum(AccountType, { message: UserValidationMessage.AccountTypeInvalid })
  public accountType!: AccountType;
}
