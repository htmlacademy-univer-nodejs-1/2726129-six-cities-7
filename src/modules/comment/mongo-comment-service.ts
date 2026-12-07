import { inject, injectable } from 'inversify';
import type { Model, Types } from 'mongoose';
import { COMPONENT } from '../../shared/components.js';
import { createDocumentNotFoundError } from '../../shared/rest/middleware/document-exists.middleware.js';
import { INITIAL_COMMENT_COUNT, INITIAL_RATING } from '../../types/offer.js';
import { SortType } from '../../types/sort-type.js';
import type { StoredOffer } from '../offer/offer-model.js';
import type { UserRecord } from '../user/user-model.js';
import type { PopulatedComment, StoredComment } from './comment-model.js';
import type { CommentService } from './comment-service.js';
import type { CreateCommentDto } from './dto/create-comment.dto.js';

type OfferCommentStatistics = {
  _id: Types.ObjectId;
  commentCount: number;
  averageRating: number;
};

const SERVICE_NAME = 'MongoCommentService';
const OFFER_ENTITY_NAME = 'Предложение';
const MAX_COMMENT_COUNT = 50;
const RATING_PRECISION = 10;
const COMMENT_COUNT_INCREMENT = 1;
const AUTHOR_FIELD = 'author';

function roundRating(value: number): number {
  return Math.round((value + Number.EPSILON) * RATING_PRECISION) / RATING_PRECISION;
}

@injectable()
export class MongoCommentService implements CommentService {
  constructor(
    @inject(COMPONENT.CommentModel) private readonly commentModel: Model<StoredComment>,
    @inject(COMPONENT.OfferModel) private readonly offerModel: Model<StoredOffer>,
  ) {}

  public async create(
    offerId: string,
    { text, rating }: CreateCommentDto,
    authorId: string,
  ): Promise<PopulatedComment> {
    const offerExists = await this.offerModel.exists({ _id: offerId }).exec();
    if (!offerExists) {
      throw createDocumentNotFoundError(OFFER_ENTITY_NAME, offerId, SERVICE_NAME);
    }

    const created = await this.commentModel.create({
      text,
      rating,
      offer: offerId,
      author: authorId,
    });

    await this.updateOfferStatistics(created.offer);

    const comment = await this.commentModel.findById(created._id)
      .populate<{ author: UserRecord }>(AUTHOR_FIELD)
      .lean<PopulatedComment>()
      .exec();

    if (!comment) {
      throw new Error('Не удалось загрузить созданный комментарий.');
    }

    return comment;
  }

  public async findByOfferId(offerId: string): Promise<PopulatedComment[]> {
    return this.commentModel.find({ offer: offerId })
      .sort({ publicationDate: SortType.Down, _id: SortType.Down })
      .limit(MAX_COMMENT_COUNT)
      .populate<{ author: UserRecord }>(AUTHOR_FIELD)
      .lean<PopulatedComment[]>()
      .exec();
  }

  public async deleteByOfferId(offerId: string): Promise<number> {
    const result = await this.commentModel.deleteMany({ offer: offerId }).exec();
    return result.deletedCount;
  }

  private async updateOfferStatistics(offerId: Types.ObjectId): Promise<void> {
    const [statistics] = await this.commentModel.aggregate<OfferCommentStatistics>([
      { $match: { offer: offerId } },
      {
        $group: {
          _id: '$offer',
          commentCount: { $sum: COMMENT_COUNT_INCREMENT },
          averageRating: { $avg: '$rating' },
        },
      },
    ]).exec();

    const commentCount = statistics ? statistics.commentCount : INITIAL_COMMENT_COUNT;
    const rating = statistics ? roundRating(statistics.averageRating) : INITIAL_RATING;

    await this.offerModel.findByIdAndUpdate(offerId, { commentCount, rating }).exec();
  }
}
