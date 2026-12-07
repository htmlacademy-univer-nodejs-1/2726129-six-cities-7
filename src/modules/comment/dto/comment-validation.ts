import { OFFER_LIMITS } from '../../../types/offer.js';

export const CommentValidationLimit = {
  TextMinLength: 5,
  TextMaxLength: 1024,
  MinRating: OFFER_LIMITS.rating.min,
  MaxRating: OFFER_LIMITS.rating.max,
} as const;

export const CommentValidationMessage = {
  TextInvalidFormat: 'Текст комментария должен быть строкой.',
  TextLength: `Длина комментария должна быть от ${CommentValidationLimit.TextMinLength} до ${CommentValidationLimit.TextMaxLength} символов.`,
  RatingInvalidFormat: 'Рейтинг комментария должен быть целым числом.',
  RatingMinValue: `Минимальный рейтинг — ${CommentValidationLimit.MinRating}.`,
  RatingMaxValue: `Максимальный рейтинг — ${CommentValidationLimit.MaxRating}.`,
  AuthorIdInvalid: 'Идентификатор автора должен быть корректным ObjectID.',
} as const;
