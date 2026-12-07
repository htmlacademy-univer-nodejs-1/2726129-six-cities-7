import { Type } from 'class-transformer';
import {
  ArrayMaxSize,
  ArrayMinSize,
  ArrayUnique,
  IsArray,
  IsBoolean,
  IsEnum,
  IsInt,
  IsISO8601,
  IsObject,
  IsString,
  Length,
  Matches,
  Max,
  Min,
  ValidateIf,
  ValidateNested,
} from 'class-validator';
import { isValueProvided } from '../../../shared/rest/validation-error.js';
import { Amenity, City, HousingType } from '../../../types/offer.js';
import { CoordinatesDto } from './coordinates.dto.js';
import {
  NON_EMPTY_TEXT_PATTERN,
  OfferValidationLimit,
  OfferValidationMessage,
} from './offer-validation.js';

export class UpdateOfferDto {
  @ValidateIf(isValueProvided)
  @IsString({ message: OfferValidationMessage.TitleInvalidFormat })
  @Length(OfferValidationLimit.TitleMinLength, OfferValidationLimit.TitleMaxLength, {
    message: OfferValidationMessage.TitleLength,
  })
  public title?: string;

  @ValidateIf(isValueProvided)
  @IsString({ message: OfferValidationMessage.DescriptionInvalidFormat })
  @Length(OfferValidationLimit.DescriptionMinLength, OfferValidationLimit.DescriptionMaxLength, {
    message: OfferValidationMessage.DescriptionLength,
  })
  public description?: string;

  @ValidateIf(isValueProvided)
  @IsISO8601({ strict: true }, { message: OfferValidationMessage.PublicationDateInvalidFormat })
  public publicationDate?: string;

  @ValidateIf(isValueProvided)
  @IsEnum(City, { message: OfferValidationMessage.CityInvalid })
  public city?: City;

  @ValidateIf(isValueProvided)
  @IsString({ message: OfferValidationMessage.PreviewImageInvalidFormat })
  @Matches(NON_EMPTY_TEXT_PATTERN, { message: OfferValidationMessage.PreviewImageInvalidFormat })
  public previewImage?: string;

  @ValidateIf(isValueProvided)
  @IsArray({ message: OfferValidationMessage.ImagesInvalidFormat })
  @ArrayMinSize(OfferValidationLimit.ImageCount, { message: OfferValidationMessage.ImagesExactCount })
  @ArrayMaxSize(OfferValidationLimit.ImageCount, { message: OfferValidationMessage.ImagesExactCount })
  @IsString({ each: true, message: OfferValidationMessage.ImageItemInvalidFormat })
  @Matches(NON_EMPTY_TEXT_PATTERN, { each: true, message: OfferValidationMessage.ImageItemInvalidFormat })
  public images?: string[];

  @ValidateIf(isValueProvided)
  @IsBoolean({ message: OfferValidationMessage.IsPremiumInvalidFormat })
  public isPremium?: boolean;

  @ValidateIf(isValueProvided)
  @IsEnum(HousingType, { message: OfferValidationMessage.HousingTypeInvalid })
  public housingType?: HousingType;

  @ValidateIf(isValueProvided)
  @IsInt({ message: OfferValidationMessage.RoomCountInvalidFormat })
  @Min(OfferValidationLimit.MinRoomCount, { message: OfferValidationMessage.RoomCountMinValue })
  @Max(OfferValidationLimit.MaxRoomCount, { message: OfferValidationMessage.RoomCountMaxValue })
  public roomCount?: number;

  @ValidateIf(isValueProvided)
  @IsInt({ message: OfferValidationMessage.GuestCountInvalidFormat })
  @Min(OfferValidationLimit.MinGuestCount, { message: OfferValidationMessage.GuestCountMinValue })
  @Max(OfferValidationLimit.MaxGuestCount, { message: OfferValidationMessage.GuestCountMaxValue })
  public guestCount?: number;

  @ValidateIf(isValueProvided)
  @IsInt({ message: OfferValidationMessage.PriceInvalidFormat })
  @Min(OfferValidationLimit.MinPrice, { message: OfferValidationMessage.PriceMinValue })
  @Max(OfferValidationLimit.MaxPrice, { message: OfferValidationMessage.PriceMaxValue })
  public price?: number;

  @ValidateIf(isValueProvided)
  @IsArray({ message: OfferValidationMessage.AmenitiesInvalidFormat })
  @ArrayMinSize(OfferValidationLimit.MinAmenitiesCount, { message: OfferValidationMessage.AmenitiesMinSize })
  @ArrayUnique({ message: OfferValidationMessage.AmenitiesUnique })
  @IsEnum(Amenity, { each: true, message: OfferValidationMessage.AmenityInvalid })
  public amenities?: Amenity[];

  @ValidateIf(isValueProvided)
  @IsObject({ message: OfferValidationMessage.CoordinatesInvalidFormat })
  @ValidateNested({ message: OfferValidationMessage.CoordinatesInvalidFormat })
  @Type(() => CoordinatesDto)
  public coordinates?: CoordinatesDto;
}
