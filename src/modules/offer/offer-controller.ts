import type { Request, Response } from 'express';
import { StatusCodes } from 'http-status-codes';
import { inject, injectable } from 'inversify';
import { COMPONENT } from '../../shared/components.js';
import type { Logger } from '../../shared/logger/logger.js';
import { BaseController } from '../../shared/rest/base-controller.js';
import { HttpError } from '../../shared/rest/http-error.js';
import { HttpMethod } from '../../shared/rest/http-method.js';
import { ValidateDtoMiddleware } from '../../shared/rest/middleware/validate-dto.middleware.js';
import { ValidateObjectIdMiddleware } from '../../shared/rest/middleware/validate-object-id.middleware.js';
import { fillDto } from '../../shared/rest/transform-dto.js';
import { City } from '../../types/offer.js';
import type { UserService } from '../user/user-service.js';
import { CreateOfferDto } from './dto/create-offer.dto.js';
import { UpdateOfferDto } from './dto/update-offer.dto.js';
import type { OfferService } from './offer-service.js';
import { OfferDetailRdo } from './rdo/offer-detail.rdo.js';
import { OfferSummaryRdo } from './rdo/offer-summary.rdo.js';

const OfferRoute = {
  Root: '/',
  PremiumByCity: '/premium/:city',
  OfferById: '/:offerId',
} as const;

const CONTROLLER_NAME = 'OfferController';
const OFFER_ID_PARAMETER = 'offerId';
const POSITIVE_INTEGER_PATTERN = /^[1-9]\d*$/u;
const VALID_CITIES = new Set<string>(Object.values(City));
const AVAILABLE_CITIES_TEXT = Object.values(City).join(', ');

function parseOfferLimit(queryLimit: unknown): number | undefined {
  if (queryLimit === undefined) {
    return undefined;
  }

  if (typeof queryLimit !== 'string' || !POSITIVE_INTEGER_PATTERN.test(queryLimit.trim())) {
    throw new HttpError(
      StatusCodes.BAD_REQUEST,
      'Параметр limit должен быть целым положительным числом.',
      CONTROLLER_NAME,
    );
  }

  const parsedLimit = Number(queryLimit.trim());
  if (!Number.isSafeInteger(parsedLimit)) {
    throw new HttpError(
      StatusCodes.BAD_REQUEST,
      'Параметр limit превышает допустимое целое значение.',
      CONTROLLER_NAME,
    );
  }

  return parsedLimit;
}

function createOfferNotFoundError(offerId: string): HttpError {
  return new HttpError(
    StatusCodes.NOT_FOUND,
    `Предложение с идентификатором «${offerId}» не найдено.`,
    CONTROLLER_NAME,
  );
}

@injectable()
export class OfferController extends BaseController {
  constructor(
    @inject(COMPONENT.Logger) logger: Logger,
    @inject(COMPONENT.OfferService) private readonly offerService: OfferService,
    @inject(COMPONENT.UserService) private readonly userService: UserService,
  ) {
    super(logger);

    const validateOfferIdMiddleware = new ValidateObjectIdMiddleware(OFFER_ID_PARAMETER);

    this.addRoute({ path: OfferRoute.Root, method: HttpMethod.Get, handler: this.index });
    this.addRoute({
      path: OfferRoute.Root,
      method: HttpMethod.Post,
      handler: this.create,
      middlewares: [new ValidateDtoMiddleware(CreateOfferDto)],
    });
    this.addRoute({
      path: OfferRoute.PremiumByCity,
      method: HttpMethod.Get,
      handler: this.indexPremium,
    });
    this.addRoute({
      path: OfferRoute.OfferById,
      method: HttpMethod.Get,
      handler: this.show,
      middlewares: [validateOfferIdMiddleware],
    });
    this.addRoute({
      path: OfferRoute.OfferById,
      method: HttpMethod.Patch,
      handler: this.update,
      middlewares: [validateOfferIdMiddleware, new ValidateDtoMiddleware(UpdateOfferDto, true)],
    });
    this.addRoute({
      path: OfferRoute.OfferById,
      method: HttpMethod.Delete,
      handler: this.delete,
      middlewares: [validateOfferIdMiddleware],
    });
  }

  public async index(request: Request, response: Response): Promise<void> {
    const limit = parseOfferLimit(request.query.limit);
    const offers = await this.offerService.find(limit);
    this.sendOk(response, fillDto(OfferSummaryRdo, offers));
  }

  public async create(
    request: Request<Record<string, string>, Record<string, unknown>, CreateOfferDto>,
    response: Response,
  ): Promise<void> {
    if (!await this.userService.exists(request.body.authorId)) {
      throw new HttpError(
        StatusCodes.NOT_FOUND,
        `Пользователь с идентификатором «${request.body.authorId}» не найден.`,
        CONTROLLER_NAME,
      );
    }

    const createdOffer = await this.offerService.create(request.body);
    this.sendCreated(response, fillDto(OfferDetailRdo, createdOffer));
  }

  public async indexPremium(request: Request, response: Response): Promise<void> {
    const { city } = request.params;
    if (!VALID_CITIES.has(city)) {
      throw new HttpError(
        StatusCodes.BAD_REQUEST,
        `Город «${city}» не поддерживается. Доступные города: ${AVAILABLE_CITIES_TEXT}.`,
        CONTROLLER_NAME,
      );
    }

    const offers = await this.offerService.findPremiumByCity(city as City);
    this.sendOk(response, fillDto(OfferSummaryRdo, offers));
  }

  public async show(request: Request, response: Response): Promise<void> {
    const { offerId } = request.params;
    const offer = await this.offerService.findById(offerId);

    if (!offer) {
      throw createOfferNotFoundError(offerId);
    }

    this.sendOk(response, fillDto(OfferDetailRdo, offer));
  }

  public async update(
    request: Request<Record<string, string>, Record<string, unknown>, UpdateOfferDto>,
    response: Response,
  ): Promise<void> {
    const { offerId } = request.params;
    const updatedOffer = await this.offerService.updateById(offerId, request.body);

    if (!updatedOffer) {
      throw createOfferNotFoundError(offerId);
    }

    this.sendOk(response, fillDto(OfferDetailRdo, updatedOffer));
  }

  public async delete(request: Request, response: Response): Promise<void> {
    const { offerId } = request.params;
    const deletedOffer = await this.offerService.deleteById(offerId);

    if (!deletedOffer) {
      throw createOfferNotFoundError(offerId);
    }

    this.sendNoContent(response);
  }
}
