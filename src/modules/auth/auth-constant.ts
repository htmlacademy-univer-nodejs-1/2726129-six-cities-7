export const AuthSetting = {
  Algorithm: 'HS256',
  ExpirationTime: '2d',
  AuthorizationScheme: 'bearer',
  MillisecondsInSecond: 1000,
} as const;

export const AuthErrorMessage = {
  InvalidCredentials: 'Неверный email или пароль.',
  InvalidToken: 'Некорректный или истёкший токен авторизации.',
  Unauthorized: 'Для выполнения операции требуется авторизация.',
  AnonymousOnly: 'Операция недоступна для авторизованных пользователей.',
  UserNotFound: 'Пользователь, связанный с токеном авторизации, не найден.',
} as const;
