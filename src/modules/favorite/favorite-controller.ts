import type { Request, Response } from 'express';
import { inject, injectable } from 'inversify';
import { COMPONENT } from '../../shared/components.js';
import type { Logger } from '../../shared/logger/logger.js';
import { BaseController } from '../../shared/rest/base-controller.js';
import { HttpMethod } from '../../shared/rest/http-method.js';
import {
  createDocumentNotFoundError,
  DocumentExistsMiddleware,
} from '../../shared/rest/middleware/document-exists.middleware.js';
import {
  getAuthenticatedUserId,
  PrivateRouteMiddleware,
} from '../../shared/rest/middleware/private-route.middleware.js';
import { ValidateObjectIdMiddleware } from '../../shared/rest/middleware/validate-object-id.middleware.js';
import { fillDto } from '../../shared/rest/transform-dto.js';
import type { OfferService } from '../offer/offer-service.js';
import { OfferDetailRdo } from '../offer/rdo/offer-detail.rdo.js';
import { OfferSummaryRdo } from '../offer/rdo/offer-summary.rdo.js';
import type { UserService } from '../user/user-service.js';

const FavoriteRoute = {
  Root: '/',
  OfferById: '/:offerId',
} as const;

const CONTROLLER_NAME = 'FavoriteController';
const OFFER_ID_PARAMETER = 'offerId';
const OFFER_ENTITY_NAME = 'Предложение';

@injectable()
export class FavoriteController extends BaseController {
  constructor(
    @inject(COMPONENT.Logger) logger: Logger,
    @inject(COMPONENT.OfferService) private readonly offerService: OfferService,
    @inject(COMPONENT.UserService) private readonly userService: UserService,
  ) {
    super(logger);

    const privateRouteMiddleware = new PrivateRouteMiddleware();
    const validateOfferIdMiddleware = new ValidateObjectIdMiddleware(OFFER_ID_PARAMETER);
    const offerExistsMiddleware = new DocumentExistsMiddleware(
      this.offerService,
      OFFER_ENTITY_NAME,
      OFFER_ID_PARAMETER,
    );

    this.addRoute({
      path: FavoriteRoute.Root,
      method: HttpMethod.Get,
      handler: this.index,
      middlewares: [privateRouteMiddleware],
    });
    this.addRoute({
      path: FavoriteRoute.OfferById,
      method: HttpMethod.Post,
      handler: this.create,
      middlewares: [privateRouteMiddleware, validateOfferIdMiddleware, offerExistsMiddleware],
    });
    this.addRoute({
      path: FavoriteRoute.OfferById,
      method: HttpMethod.Delete,
      handler: this.delete,
      middlewares: [privateRouteMiddleware, validateOfferIdMiddleware, offerExistsMiddleware],
    });
  }

  public async index(request: Request, response: Response): Promise<void> {
    const userId = await getAuthenticatedUserId(request, this.userService, CONTROLLER_NAME);
    const offers = await this.offerService.findFavorites(userId);
    this.sendOk(response, fillDto(OfferSummaryRdo, offers));
  }

  public async create(request: Request, response: Response): Promise<void> {
    const userId = await getAuthenticatedUserId(request, this.userService, CONTROLLER_NAME);
    const offer = await this.offerService.addToFavorites(request.params.offerId, userId);
    if (!offer) {
      throw createDocumentNotFoundError(OFFER_ENTITY_NAME, request.params.offerId, CONTROLLER_NAME);
    }

    this.sendOk(response, fillDto(OfferDetailRdo, offer));
  }

  public async delete(request: Request, response: Response): Promise<void> {
    const userId = await getAuthenticatedUserId(request, this.userService, CONTROLLER_NAME);
    const offer = await this.offerService.removeFromFavorites(request.params.offerId, userId);
    if (!offer) {
      throw createDocumentNotFoundError(OFFER_ENTITY_NAME, request.params.offerId, CONTROLLER_NAME);
    }

    this.sendOk(response, fillDto(OfferDetailRdo, offer));
  }
}
