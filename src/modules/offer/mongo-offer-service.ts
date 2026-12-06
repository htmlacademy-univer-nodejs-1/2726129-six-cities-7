import { inject, injectable } from 'inversify';
import type { Model } from 'mongoose';
import { COMPONENT } from '../../shared/components.js';
import type { NewOffer, StoredOffer } from './offer-model.js';
import type { OfferService } from './offer-service.js';

@injectable()
export class MongoOfferService implements OfferService {
  constructor(@inject(COMPONENT.OfferModel) private readonly model: Model<StoredOffer>) {}

  public async findById(id: string): Promise<StoredOffer | null> {
    return this.model.findById(id).lean<StoredOffer>().exec();
  }

  public async create(offer: NewOffer): Promise<StoredOffer> {
    return (await this.model.create(offer)).toObject();
  }

  public async createMany(offers: NewOffer[]): Promise<number> {
    const result = await this.model.insertMany(offers, { rawResult: true });
    if (!result.acknowledged) {
      throw new Error('MongoDB не подтвердила запись предложений.');
    }

    return result.insertedCount;
  }
}
