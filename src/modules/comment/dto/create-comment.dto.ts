import { IsInt, IsMongoId, IsString, Length, Max, Min } from 'class-validator';
import { CommentValidationLimit, CommentValidationMessage } from './comment-validation.js';

export class CreateCommentDto {
  @IsString({ message: CommentValidationMessage.TextInvalidFormat })
  @Length(CommentValidationLimit.TextMinLength, CommentValidationLimit.TextMaxLength, {
    message: CommentValidationMessage.TextLength,
  })
  public text!: string;

  @IsInt({ message: CommentValidationMessage.RatingInvalidFormat })
  @Min(CommentValidationLimit.MinRating, { message: CommentValidationMessage.RatingMinValue })
  @Max(CommentValidationLimit.MaxRating, { message: CommentValidationMessage.RatingMaxValue })
  public rating!: number;

  @IsMongoId({ message: CommentValidationMessage.AuthorIdInvalid })
  public authorId!: string;
}
