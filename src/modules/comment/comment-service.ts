import type { CreateCommentDto } from './dto/create-comment.dto.js';
import type { PopulatedComment } from './comment-model.js';

export interface CommentService {
  create(offerId: string, commentData: CreateCommentDto, authorId: string): Promise<PopulatedComment>;
  findByOfferId(offerId: string): Promise<PopulatedComment[]>;
  deleteByOfferId(offerId: string): Promise<number>;
}
