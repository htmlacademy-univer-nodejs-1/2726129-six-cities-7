import { Expose, Transform, Type } from 'class-transformer';
import { extractEntityId } from '../../../shared/rest/transform-dto.js';
import { UserRdo } from '../../user/rdo/user.rdo.js';

export class CommentRdo {
  @Expose()
  @Transform(extractEntityId)
  public id!: string;

  @Expose()
  public text!: string;

  @Expose()
  public publicationDate!: Date;

  @Expose()
  public rating!: number;

  @Expose()
  @Type(() => UserRdo)
  public author!: UserRdo;
}
