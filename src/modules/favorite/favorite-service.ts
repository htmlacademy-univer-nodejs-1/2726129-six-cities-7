import type { Types } from 'mongoose';
import type { FavoriteDto } from './dto/favorite.dto.js';

export interface FavoriteService {
  add(favoriteData: FavoriteDto): Promise<void>;
  remove(favoriteData: FavoriteDto): Promise<void>;
  exists(userId: string, offerId: string): Promise<boolean>;
  findOfferIdsByUserId(userId: string, offerIds?: Types.ObjectId[]): Promise<Types.ObjectId[]>;
  deleteByOfferId(offerId: string): Promise<number>;
}
