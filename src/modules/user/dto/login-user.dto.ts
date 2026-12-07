import { IsEmail, IsString, Length } from 'class-validator';
import { UserValidationLimit, UserValidationMessage } from './user-validation.js';

export class LoginUserDto {
  @IsEmail({}, { message: UserValidationMessage.EmailInvalidFormat })
  public email!: string;

  @IsString({ message: UserValidationMessage.PasswordInvalidFormat })
  @Length(UserValidationLimit.PasswordMinLength, UserValidationLimit.PasswordMaxLength, {
    message: UserValidationMessage.PasswordLength,
  })
  public password!: string;
}
