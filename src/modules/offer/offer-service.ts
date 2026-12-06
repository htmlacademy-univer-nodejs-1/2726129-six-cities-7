import type { NewOffer, StoredOffer } from './offer-model.js';

export interface OfferService {
  findById(id: string): Promise<StoredOffer | null>;
  create(offer: NewOffer): Promise<StoredOffer>;
  createMany(offers: NewOffer[]): Promise<number>;
}
