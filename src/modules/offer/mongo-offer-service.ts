import { inject, injectable } from 'inversify';
import type { Model } from 'mongoose';
import { COMPONENT } from '../../shared/components.js';
import { INITIAL_COMMENT_COUNT, INITIAL_RATING } from '../../types/offer.js';
import type { City } from '../../types/offer.js';
import { SortType } from '../../types/sort-type.js';
import type { CommentService } from '../comment/comment-service.js';
import type { FavoriteService } from '../favorite/favorite-service.js';
import type { UserRecord } from '../user/user-model.js';
import type { CreateOfferDto } from './dto/create-offer.dto.js';
import type { UpdateOfferDto } from './dto/update-offer.dto.js';
import type { NewOffer, PopulatedOffer, StoredOffer } from './offer-model.js';
import type { OfferService } from './offer-service.js';

const OfferQueryLimit = {
  Default: 60,
  Premium: 3,
} as const;

const AUTHOR_FIELD = 'author';

const UPDATABLE_OFFER_FIELDS = [
  'title',
  'description',
  'publicationDate',
  'city',
  'previewImage',
  'images',
  'isPremium',
  'housingType',
  'roomCount',
  'guestCount',
  'price',
  'amenities',
  'coordinates',
] as const;

type UpdatableOfferField = typeof UPDATABLE_OFFER_FIELDS[number];
type OfferUpdatePayload = {
  [Key in UpdatableOfferField]?: Key extends 'publicationDate' ? Date : UpdateOfferDto[Key];
};

function buildOfferUpdatePayload(offerData: UpdateOfferDto): OfferUpdatePayload {
  const payload: OfferUpdatePayload = {};

  for (const field of UPDATABLE_OFFER_FIELDS) {
    const value = offerData[field];
    if (value !== undefined) {
      const normalizedValue = field === 'publicationDate' && typeof value === 'string'
        ? new Date(value)
        : value;
      Object.assign(payload, { [field]: normalizedValue });
    }
  }

  return payload;
}

@injectable()
export class MongoOfferService implements OfferService {
  constructor(
    @inject(COMPONENT.OfferModel) private readonly model: Model<StoredOffer>,
    @inject(COMPONENT.CommentService) private readonly commentService: CommentService,
    @inject(COMPONENT.FavoriteService) private readonly favoriteService: FavoriteService,
  ) {}

  public async find(limit: number = OfferQueryLimit.Default, userId?: string): Promise<PopulatedOffer[]> {
    const offerLimit = Number.isInteger(limit) && limit > 0 ? limit : OfferQueryLimit.Default;
    const offers = await this.model.find()
      .sort({ publicationDate: SortType.Down, _id: SortType.Down })
      .limit(offerLimit)
      .populate<{ author: UserRecord }>(AUTHOR_FIELD)
      .lean<PopulatedOffer[]>()
      .exec();

    return this.applyFavoriteFlags(offers, userId);
  }

  public async findById(offerId: string, userId?: string): Promise<PopulatedOffer | null> {
    const offer = await this.model.findById(offerId)
      .populate<{ author: UserRecord }>(AUTHOR_FIELD)
      .lean<PopulatedOffer>()
      .exec();

    if (!offer) {
      return null;
    }

    return this.applyFavoriteFlag(offer, userId);
  }

  public async findPremiumByCity(city: City, userId?: string): Promise<PopulatedOffer[]> {
    const offers = await this.model.find({ city, isPremium: true })
      .sort({ publicationDate: SortType.Down, _id: SortType.Down })
      .limit(OfferQueryLimit.Premium)
      .populate<{ author: UserRecord }>(AUTHOR_FIELD)
      .lean<PopulatedOffer[]>()
      .exec();

    return this.applyFavoriteFlags(offers, userId);
  }

  public async findFavorites(userId: string): Promise<PopulatedOffer[]> {
    const favoriteOfferIds = await this.favoriteService.findOfferIdsByUserId(userId);
    if (favoriteOfferIds.length === 0) {
      return [];
    }

    const offers = await this.model.find({ _id: { $in: favoriteOfferIds } })
      .sort({ publicationDate: SortType.Down, _id: SortType.Down })
      .populate<{ author: UserRecord }>(AUTHOR_FIELD)
      .lean<PopulatedOffer[]>()
      .exec();

    return offers.map((offer) => ({ ...offer, isFavorite: true }));
  }

  public async create({
    title,
    description,
    publicationDate,
    city,
    previewImage,
    images,
    isPremium,
    housingType,
    roomCount,
    guestCount,
    price,
    amenities,
    coordinates,
  }: CreateOfferDto, authorId: string): Promise<PopulatedOffer> {
    const created = await this.model.create({
      title,
      description,
      ...(publicationDate ? { publicationDate: new Date(publicationDate) } : {}),
      city,
      previewImage,
      images,
      isPremium,
      isFavorite: false,
      rating: INITIAL_RATING,
      housingType,
      roomCount,
      guestCount,
      price,
      amenities,
      author: authorId,
      commentCount: INITIAL_COMMENT_COUNT,
      coordinates,
    });

    const offer = await this.findById(created._id.toString());
    if (!offer) {
      throw new Error('Не удалось загрузить созданное предложение.');
    }

    return offer;
  }

  public async createMany(offers: NewOffer[]): Promise<number> {
    const result = await this.model.insertMany(offers, { rawResult: true });
    if (!result.acknowledged) {
      throw new Error('MongoDB не подтвердила запись предложений.');
    }

    return result.insertedCount;
  }

  public async updateById(offerId: string, offerData: UpdateOfferDto, userId?: string): Promise<PopulatedOffer | null> {
    const updated = await this.model.findByIdAndUpdate(offerId, buildOfferUpdatePayload(offerData), { new: true })
      .populate<{ author: UserRecord }>(AUTHOR_FIELD)
      .lean<PopulatedOffer>()
      .exec();

    if (!updated) {
      return null;
    }

    return this.applyFavoriteFlag(updated, userId);
  }

  public async deleteById(offerId: string): Promise<StoredOffer | null> {
    const deleted = await this.model.findByIdAndDelete(offerId).lean<StoredOffer>().exec();
    if (!deleted) {
      return null;
    }

    await Promise.all([
      this.commentService.deleteByOfferId(offerId),
      this.favoriteService.deleteByOfferId(offerId),
    ]);

    return deleted;
  }

  public async addToFavorites(offerId: string, userId: string): Promise<PopulatedOffer | null> {
    const offer = await this.findById(offerId);
    if (!offer) {
      return null;
    }

    await this.favoriteService.add({ userId, offerId });
    return { ...offer, isFavorite: true };
  }

  public async removeFromFavorites(offerId: string, userId: string): Promise<PopulatedOffer | null> {
    const offer = await this.findById(offerId);
    if (!offer) {
      return null;
    }

    await this.favoriteService.remove({ userId, offerId });
    return { ...offer, isFavorite: false };
  }

  public async exists(offerId: string): Promise<boolean> {
    return Boolean(await this.model.exists({ _id: offerId }).exec());
  }

  private async applyFavoriteFlag(offer: PopulatedOffer, userId?: string): Promise<PopulatedOffer> {
    if (!userId) {
      return { ...offer, isFavorite: false };
    }

    const isFavorite = await this.favoriteService.exists(userId, offer._id.toString());
    return { ...offer, isFavorite };
  }

  private async applyFavoriteFlags(offers: PopulatedOffer[], userId?: string): Promise<PopulatedOffer[]> {
    if (!userId || offers.length === 0) {
      return offers.map((offer) => ({ ...offer, isFavorite: false }));
    }

    const favoriteOfferIds = await this.favoriteService.findOfferIdsByUserId(
      userId,
      offers.map((offer) => offer._id),
    );
    const favoriteIdSet = new Set(favoriteOfferIds.map((offerId) => offerId.toString()));

    return offers.map((offer) => ({
      ...offer,
      isFavorite: favoriteIdSet.has(offer._id.toString()),
    }));
  }
}
