import type { City } from '../../types/offer.js';
import type { CreateOfferDto } from './dto/create-offer.dto.js';
import type { UpdateOfferDto } from './dto/update-offer.dto.js';
import type { NewOffer, PopulatedOffer, StoredOffer } from './offer-model.js';

export interface OfferService {
  find(limit?: number, userId?: string): Promise<PopulatedOffer[]>;
  findById(offerId: string, userId?: string): Promise<PopulatedOffer | null>;
  findPremiumByCity(city: City, userId?: string): Promise<PopulatedOffer[]>;
  findFavorites(userId: string): Promise<PopulatedOffer[]>;
  create(offerData: CreateOfferDto): Promise<PopulatedOffer>;
  createMany(offers: NewOffer[]): Promise<number>;
  updateById(offerId: string, offerData: UpdateOfferDto, userId?: string): Promise<PopulatedOffer | null>;
  deleteById(offerId: string): Promise<StoredOffer | null>;
  addToFavorites(offerId: string, userId: string): Promise<PopulatedOffer | null>;
  removeFromFavorites(offerId: string, userId: string): Promise<PopulatedOffer | null>;
  exists(offerId: string): Promise<boolean>;
}
