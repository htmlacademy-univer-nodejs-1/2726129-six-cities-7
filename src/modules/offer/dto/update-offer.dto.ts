import type { Amenity, City, Coordinates, HousingType } from '../../../types/offer.js';

export class UpdateOfferDto {
  public title?: string;
  public description?: string;
  public publicationDate?: Date;
  public city?: City;
  public previewImage?: string;
  public images?: string[];
  public isPremium?: boolean;
  public housingType?: HousingType;
  public roomCount?: number;
  public guestCount?: number;
  public price?: number;
  public amenities?: Amenity[];
  public coordinates?: Coordinates;
}
