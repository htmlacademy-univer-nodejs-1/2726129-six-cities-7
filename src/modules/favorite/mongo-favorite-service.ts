import { inject, injectable } from 'inversify';
import mongoose from 'mongoose';
import type { FilterQuery, Model, Types } from 'mongoose';
import { COMPONENT } from '../../shared/components.js';
import { MongoErrorCode } from '../../shared/database/mongo-error-code.js';
import type { FavoriteDto } from './dto/favorite.dto.js';
import type { StoredFavorite } from './favorite-model.js';
import type { FavoriteService } from './favorite-service.js';

const OFFER_SELECT_FIELDS = 'offer -_id';

@injectable()
export class MongoFavoriteService implements FavoriteService {
  constructor(@inject(COMPONENT.FavoriteModel) private readonly model: Model<StoredFavorite>) {}

  public async add({ userId, offerId }: FavoriteDto): Promise<void> {
    await this.model.init();

    try {
      await this.model.updateOne(
        { user: userId, offer: offerId },
        { $setOnInsert: { user: userId, offer: offerId } },
        { upsert: true },
      ).exec();
    } catch (error) {
      if (error instanceof mongoose.mongo.MongoServerError && error.code === MongoErrorCode.DuplicateKey) {
        return;
      }

      throw error;
    }
  }

  public async remove({ userId, offerId }: FavoriteDto): Promise<void> {
    await this.model.deleteOne({ user: userId, offer: offerId }).exec();
  }

  public async exists(userId: string, offerId: string): Promise<boolean> {
    return Boolean(await this.model.exists({ user: userId, offer: offerId }).exec());
  }

  public async findOfferIdsByUserId(userId: string, offerIds?: Types.ObjectId[]): Promise<Types.ObjectId[]> {
    if (offerIds !== undefined && offerIds.length === 0) {
      return [];
    }

    const filter: FilterQuery<StoredFavorite> = { user: userId };
    if (offerIds !== undefined) {
      filter.offer = { $in: offerIds };
    }

    const favorites = await this.model.find(filter)
      .select(OFFER_SELECT_FIELDS)
      .lean<{ offer: Types.ObjectId }[]>()
      .exec();

    return favorites.map((favorite) => favorite.offer);
  }

  public async deleteByOfferId(offerId: string): Promise<number> {
    const result = await this.model.deleteMany({ offer: offerId }).exec();
    return result.deletedCount;
  }
}
