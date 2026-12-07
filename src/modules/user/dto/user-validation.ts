export const UserValidationLimit = {
  NameMinLength: 1,
  NameMaxLength: 15,
  PasswordMinLength: 6,
  PasswordMaxLength: 12,
} as const;

export const AVATAR_FILE_PATTERN = /^[^\s\\]+\.(?:jpg|png)$/iu;

export const UserValidationMessage = {
  NameInvalidFormat: 'Имя пользователя должно быть строкой.',
  NameLength: `Длина имени пользователя должна быть от ${UserValidationLimit.NameMinLength} до ${UserValidationLimit.NameMaxLength} символов.`,
  EmailInvalidFormat: 'Укажите корректный адрес электронной почты.',
  AvatarInvalidFormat: 'Аватар должен быть строкой со ссылкой или путём к файлу.',
  AvatarInvalidExtension: 'Аватар должен быть изображением в формате .jpg или .png.',
  PasswordInvalidFormat: 'Пароль должен быть строкой.',
  PasswordLength: `Длина пароля должна быть от ${UserValidationLimit.PasswordMinLength} до ${UserValidationLimit.PasswordMaxLength} символов.`,
  AccountTypeInvalid: 'Тип пользователя должен быть regular или pro.',
} as const;
