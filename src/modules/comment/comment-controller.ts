import type { Request, Response } from 'express';
import { inject, injectable } from 'inversify';
import { COMPONENT } from '../../shared/components.js';
import type { Logger } from '../../shared/logger/logger.js';
import { BaseController } from '../../shared/rest/base-controller.js';
import { HttpMethod } from '../../shared/rest/http-method.js';
import {
  DocumentExistsMiddleware,
  DocumentIdSource,
} from '../../shared/rest/middleware/document-exists.middleware.js';
import { ValidateDtoMiddleware } from '../../shared/rest/middleware/validate-dto.middleware.js';
import { ValidateObjectIdMiddleware } from '../../shared/rest/middleware/validate-object-id.middleware.js';
import { fillDto } from '../../shared/rest/transform-dto.js';
import type { OfferService } from '../offer/offer-service.js';
import type { UserService } from '../user/user-service.js';
import type { CommentService } from './comment-service.js';
import { CreateCommentDto } from './dto/create-comment.dto.js';
import { CommentRdo } from './rdo/comment.rdo.js';

const CommentRoute = {
  OfferComments: '/:offerId/comments',
} as const;

const OFFER_ID_PARAMETER = 'offerId';
const AUTHOR_ID_FIELD = 'authorId';
const OFFER_ENTITY_NAME = 'Предложение';
const USER_ENTITY_NAME = 'Пользователь';

@injectable()
export class CommentController extends BaseController {
  constructor(
    @inject(COMPONENT.Logger) logger: Logger,
    @inject(COMPONENT.CommentService) private readonly commentService: CommentService,
    @inject(COMPONENT.OfferService) private readonly offerService: OfferService,
    @inject(COMPONENT.UserService) private readonly userService: UserService,
  ) {
    super(logger);

    const validateOfferIdMiddleware = new ValidateObjectIdMiddleware(OFFER_ID_PARAMETER);
    const offerExistsMiddleware = new DocumentExistsMiddleware(
      this.offerService,
      OFFER_ENTITY_NAME,
      OFFER_ID_PARAMETER,
    );
    const authorExistsMiddleware = new DocumentExistsMiddleware(
      this.userService,
      USER_ENTITY_NAME,
      AUTHOR_ID_FIELD,
      DocumentIdSource.Body,
    );

    this.addRoute({
      path: CommentRoute.OfferComments,
      method: HttpMethod.Get,
      handler: this.index,
      middlewares: [validateOfferIdMiddleware, offerExistsMiddleware],
    });
    this.addRoute({
      path: CommentRoute.OfferComments,
      method: HttpMethod.Post,
      handler: this.create,
      middlewares: [
        validateOfferIdMiddleware,
        new ValidateDtoMiddleware(CreateCommentDto),
        offerExistsMiddleware,
        authorExistsMiddleware,
      ],
    });
  }

  public async index(request: Request, response: Response): Promise<void> {
    const { offerId } = request.params;
    const comments = await this.commentService.findByOfferId(offerId);
    this.sendOk(response, fillDto(CommentRdo, comments));
  }

  public async create(
    request: Request<Record<string, string>, Record<string, unknown>, CreateCommentDto>,
    response: Response,
  ): Promise<void> {
    const { offerId } = request.params;
    const createdComment = await this.commentService.create(offerId, request.body);
    this.sendCreated(response, fillDto(CommentRdo, createdComment));
  }
}
