import { plainToInstance } from 'class-transformer';
import type { Request } from 'express';
import type { ParamsDictionary } from 'express-serve-static-core';
import { StatusCodes } from 'http-status-codes';
import { inject, injectable } from 'inversify';
import { AuthenticateMiddleware, requireSession } from '../../../rest/authenticate.middleware.js';
import type { SessionResponse } from '../../../rest/authenticate.middleware.js';
import { Authentication } from '../../../rest/authentication.js';
import { Controller } from '../../../rest/controller.js';
import { DocumentExistsMiddleware } from '../../../rest/document-exists.middleware.js';
import { HttpError } from '../../../rest/http-error.js';
import { RESPONSE_OPTIONS } from '../../../rest/response-options.js';
import { ValidateBodyMiddleware } from '../../../rest/validate-body.middleware.js';
import { ValidateObjectIdMiddleware } from '../../../rest/validate-object-id.middleware.js';
import { City } from '../../types/index.js';
import type { OfferServiceInterface } from './offer-service.interface.js';
import { offerNotFound, requireOfferMutationResult, requireOfferResult } from './offer.http.js';
import { OfferRequestDto } from './offer.request.js';
import { OfferDetailsResponse, OfferSummaryResponse } from './offer.response.js';
import { OfferService } from './offer.service.js';

function parseCity(value: unknown): City {
  const city = Object.values(City).find((candidate) => candidate === value);
  if (!city) {
    throw new HttpError(StatusCodes.BAD_REQUEST, 'Укажите один из городов в спецификации.');
  }
  return city;
}

function parseLimit(value: unknown): number {
  const limit = typeof value === 'string' && /^\d+$/.test(value) ? Number(value) : NaN;
  if (!Number.isSafeInteger(limit) || limit < 1) {
    throw new HttpError(StatusCodes.BAD_REQUEST, 'Количество предложений должно быть положительным целым числом.');
  }
  return limit;
}

@injectable()
export class OfferController extends Controller {
  constructor(
    @inject(OfferService) private readonly offers: OfferServiceInterface,
    @inject(Authentication) auth: Authentication,
  ) {
    super('/offers');
    const authenticated = new AuthenticateMiddleware(auth);
    const optionalAuth = new AuthenticateMiddleware(auth, 'optional');
    const offerId = new ValidateObjectIdMiddleware('offerId');
    const offerExists = new DocumentExistsMiddleware(this.offers, 'offerId', offerNotFound);
    this.addRoute({ path: '/', method: 'get', handler: this.index, middleware: [optionalAuth] });
    this.addRoute({ path: '/', method: 'post', handler: this.create, middleware: [authenticated, new ValidateBodyMiddleware(OfferRequestDto)] });
    this.addRoute({ path: '/premium/:city', method: 'get', handler: this.indexPremium, middleware: [optionalAuth] });
    this.addRoute({ path: '/:offerId', method: 'get', handler: this.show, middleware: [optionalAuth, offerId, offerExists] });
    this.addRoute({
      path: '/:offerId', method: 'patch', handler: this.update,
      middleware: [authenticated, offerId, new ValidateBodyMiddleware(OfferRequestDto, { partial: true })],
    });
    this.addRoute({ path: '/:offerId', method: 'delete', handler: this.delete, middleware: [authenticated, offerId] });
  }

  private async index(request: Request, response: SessionResponse): Promise<void> {
    const userId = response.locals.session?.userId;
    const { city, limit } = request.query;
    const offers = await this.offers.find({
      userId,
      city: city === undefined ? undefined : parseCity(city),
      limit: limit === undefined ? undefined : parseLimit(limit),
    });
    this.ok(response, plainToInstance(OfferSummaryResponse, offers, RESPONSE_OPTIONS));
  }

  private async indexPremium(request: Request, response: SessionResponse): Promise<void> {
    const userId = response.locals.session?.userId;
    const offers = await this.offers.findPremium(parseCity(request.params.city), userId);
    this.ok(response, plainToInstance(OfferSummaryResponse, offers, RESPONSE_OPTIONS));
  }

  private async show(request: Request, response: SessionResponse): Promise<void> {
    const userId = response.locals.session?.userId;
    const offer = requireOfferResult(await this.offers.findDetails(request.params.offerId, userId));
    this.ok(response, plainToInstance(OfferDetailsResponse, offer, RESPONSE_OPTIONS));
  }

  private async create(request: Request<ParamsDictionary, unknown, OfferRequestDto>, response: SessionResponse): Promise<void> {
    const { userId: author } = requireSession(response);
    const { postDate, ...fields } = request.body;
    const { _id } = await this.offers.create({ ...fields, postDate: new Date(postDate), author });
    const offer = requireOfferResult(await this.offers.findDetails(String(_id)));
    this.created(response, plainToInstance(OfferDetailsResponse, offer, RESPONSE_OPTIONS), `/offers/${_id}`);
  }

  private async update(request: Request<ParamsDictionary, unknown, Partial<OfferRequestDto>>, response: SessionResponse): Promise<void> {
    const { userId } = requireSession(response);
    const { postDate, ...fields } = request.body;
    const dto = postDate === undefined ? fields : { ...fields, postDate: new Date(postDate) };
    const offer = requireOfferMutationResult(await this.offers.updateById(request.params.offerId, dto, userId));
    this.ok(response, plainToInstance(OfferDetailsResponse, offer, RESPONSE_OPTIONS));
  }

  private async delete(request: Request, response: SessionResponse): Promise<void> {
    requireOfferMutationResult(await this.offers.deleteById(request.params.offerId, requireSession(response).userId));
    this.noContent(response);
  }
}
