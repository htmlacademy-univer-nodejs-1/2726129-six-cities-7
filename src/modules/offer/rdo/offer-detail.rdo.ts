import { Expose, Type } from 'class-transformer';
import type { Amenity } from '../../../types/offer.js';
import { UserRdo } from '../../user/rdo/user.rdo.js';
import { CoordinatesRdo } from './coordinates.rdo.js';
import { OfferSummaryRdo } from './offer-summary.rdo.js';

export class OfferDetailRdo extends OfferSummaryRdo {
  @Expose()
  public description!: string;

  @Expose()
  public images!: string[];

  @Expose()
  public roomCount!: number;

  @Expose()
  public guestCount!: number;

  @Expose()
  public amenities!: Amenity[];

  @Expose()
  @Type(() => UserRdo)
  public author!: UserRdo;

  @Expose()
  @Type(() => CoordinatesRdo)
  public coordinates!: CoordinatesRdo;
}
