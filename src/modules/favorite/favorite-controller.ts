import { StatusCodes } from 'http-status-codes';
import { inject, injectable } from 'inversify';
import { COMPONENT } from '../../shared/components.js';
import type { Logger } from '../../shared/logger/logger.js';
import { BaseController } from '../../shared/rest/base-controller.js';
import { HttpError } from '../../shared/rest/http-error.js';
import { HttpMethod } from '../../shared/rest/http-method.js';
import { DocumentExistsMiddleware } from '../../shared/rest/middleware/document-exists.middleware.js';
import { ValidateObjectIdMiddleware } from '../../shared/rest/middleware/validate-object-id.middleware.js';
import type { OfferService } from '../offer/offer-service.js';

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
  ) {
    super(logger);

    const validateOfferIdMiddleware = new ValidateObjectIdMiddleware(OFFER_ID_PARAMETER);
    const offerExistsMiddleware = new DocumentExistsMiddleware(
      this.offerService,
      OFFER_ENTITY_NAME,
      OFFER_ID_PARAMETER,
    );

    this.addRoute({ path: FavoriteRoute.Root, method: HttpMethod.Get, handler: FavoriteController.index });
    this.addRoute({
      path: FavoriteRoute.OfferById,
      method: HttpMethod.Post,
      handler: FavoriteController.create,
      middlewares: [validateOfferIdMiddleware, offerExistsMiddleware],
    });
    this.addRoute({
      path: FavoriteRoute.OfferById,
      method: HttpMethod.Delete,
      handler: FavoriteController.delete,
      middlewares: [validateOfferIdMiddleware, offerExistsMiddleware],
    });
  }

  private static index(): void {
    throw new HttpError(
      StatusCodes.NOT_IMPLEMENTED,
      'Получение списка избранных предложений будет реализовано после добавления авторизации.',
      CONTROLLER_NAME,
    );
  }

  private static create(): void {
    throw new HttpError(
      StatusCodes.NOT_IMPLEMENTED,
      'Добавление в избранное будет реализовано после добавления авторизации.',
      CONTROLLER_NAME,
    );
  }

  private static delete(): void {
    throw new HttpError(
      StatusCodes.NOT_IMPLEMENTED,
      'Удаление из избранного будет реализовано после добавления авторизации.',
      CONTROLLER_NAME,
    );
  }
}
