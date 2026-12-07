import { Expose, Transform } from 'class-transformer';
import { extractEntityId } from '../../../shared/rest/transform-dto.js';
import type { City, HousingType } from '../../../types/offer.js';

export class OfferSummaryRdo {
  @Expose()
  @Transform(extractEntityId)
  public id!: string;

  @Expose()
  public title!: string;

  @Expose()
  public publicationDate!: Date;

  @Expose()
  public city!: City;

  @Expose()
  public previewImage!: string;

  @Expose()
  public isPremium!: boolean;

  @Expose()
  public isFavorite!: boolean;

  @Expose()
  public rating!: number;

  @Expose()
  public housingType!: HousingType;

  @Expose()
  public price!: number;

  @Expose()
  public commentCount!: number;
}
