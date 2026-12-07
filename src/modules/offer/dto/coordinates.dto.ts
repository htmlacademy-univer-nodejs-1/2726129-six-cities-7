import { IsNumber, Max, Min } from 'class-validator';
import { OfferValidationLimit, OfferValidationMessage } from './offer-validation.js';

export class CoordinatesDto {
  @IsNumber(
    { allowNaN: false, allowInfinity: false },
    { message: OfferValidationMessage.LatitudeInvalidFormat },
  )
  @Min(OfferValidationLimit.MinLatitude, { message: OfferValidationMessage.LatitudeMinValue })
  @Max(OfferValidationLimit.MaxLatitude, { message: OfferValidationMessage.LatitudeMaxValue })
  public latitude!: number;

  @IsNumber(
    { allowNaN: false, allowInfinity: false },
    { message: OfferValidationMessage.LongitudeInvalidFormat },
  )
  @Min(OfferValidationLimit.MinLongitude, { message: OfferValidationMessage.LongitudeMinValue })
  @Max(OfferValidationLimit.MaxLongitude, { message: OfferValidationMessage.LongitudeMaxValue })
  public longitude!: number;
}
