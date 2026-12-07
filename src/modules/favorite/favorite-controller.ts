import { StatusCodes } from 'http-status-codes';
import { inject, injectable } from 'inversify';
import { COMPONENT } from '../../shared/components.js';
import type { Logger } from '../../shared/logger/logger.js';
import { BaseController } from '../../shared/rest/base-controller.js';
import { HttpError } from '../../shared/rest/http-error.js';
import { HttpMethod } from '../../shared/rest/http-method.js';

const FavoriteRoute = {
  Root: '/',
  OfferById: '/:offerId',
} as const;

const CONTROLLER_NAME = 'FavoriteController';

@injectable()
export class FavoriteController extends BaseController {
  constructor(@inject(COMPONENT.Logger) logger: Logger) {
    super(logger);

    this.addRoute({ path: FavoriteRoute.Root, method: HttpMethod.Get, handler: FavoriteController.index });
    this.addRoute({ path: FavoriteRoute.OfferById, method: HttpMethod.Post, handler: FavoriteController.add });
    this.addRoute({ path: FavoriteRoute.OfferById, method: HttpMethod.Delete, handler: FavoriteController.remove });
  }

  private static index(): void {
    throw new HttpError(
      StatusCodes.NOT_IMPLEMENTED,
      'Получение списка избранных предложений будет реализовано после добавления авторизации.',
      CONTROLLER_NAME,
    );
  }

  private static add(): void {
    throw new HttpError(
      StatusCodes.NOT_IMPLEMENTED,
      'Добавление в избранное будет реализовано после добавления авторизации.',
      CONTROLLER_NAME,
    );
  }

  private static remove(): void {
    throw new HttpError(
      StatusCodes.NOT_IMPLEMENTED,
      'Удаление из избранного будет реализовано после добавления авторизации.',
      CONTROLLER_NAME,
    );
  }
}
