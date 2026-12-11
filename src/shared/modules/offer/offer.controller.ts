import { plainToInstance } from 'class-transformer';
import type { Request, Response } from 'express';
import type { ParamsDictionary } from 'express-serve-static-core';
import { StatusCodes } from 'http-status-codes';
import { inject, injectable } from 'inversify';
import { Authentication } from '../../../rest/authentication.js';
import { Controller } from '../../../rest/controller.js';
import { DocumentExistsMiddleware } from '../../../rest/document-exists.middleware.js';
import { HttpError } from '../../../rest/http-error.js';
import { RESPONSE_OPTIONS } from '../../../rest/response-options.js';
import { ValidateBodyMiddleware } from '../../../rest/validate-body.middleware.js';
import { ValidateObjectIdMiddleware } from '../../../rest/validate-object-id.middleware.js';
import { City } from '../../types/index.js';
import type { OfferServiceInterface } from './offer-service.interface.js';
import { offerNotFound, requireOfferResult } from './offer.http.js';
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
    @inject(Authentication) private readonly auth: Authentication,
  ) {
    super('/offers');
    const offerId = new ValidateObjectIdMiddleware('offerId');
    const offerExists = new DocumentExistsMiddleware(this.offers, 'offerId', offerNotFound);
    this.addRoute({ path: '/', method: 'get', handler: this.index });
    this.addRoute({ path: '/', method: 'post', handler: this.create, middleware: [new ValidateBodyMiddleware(OfferRequestDto)] });
    this.addRoute({ path: '/premium/:city', method: 'get', handler: this.indexPremium });
    this.addRoute({ path: '/:offerId', method: 'get', handler: this.show, middleware: [offerId, offerExists] });
    this.addRoute({
      path: '/:offerId', method: 'patch', handler: this.update,
      middleware: [offerId, new ValidateBodyMiddleware(OfferRequestDto, { partial: true }), offerExists],
    });
    this.addRoute({ path: '/:offerId', method: 'delete', handler: this.delete, middleware: [offerId, offerExists] });
  }

  private async index(request: Request, response: Response): Promise<void> {
    const userId = await this.auth.optionalUserId(request.get('authorization'));
    const { city, limit } = request.query;
    const offers = await this.offers.find({
      userId,
      city: city === undefined ? undefined : parseCity(city),
      limit: limit === undefined ? undefined : parseLimit(limit),
    });
    this.ok(response, plainToInstance(OfferSummaryResponse, offers, RESPONSE_OPTIONS));
  }

  private async indexPremium(request: Request, response: Response): Promise<void> {
    const userId = await this.auth.optionalUserId(request.get('authorization'));
    const offers = await this.offers.findPremium(parseCity(request.params.city), userId);
    this.ok(response, plainToInstance(OfferSummaryResponse, offers, RESPONSE_OPTIONS));
  }

  private async show(request: Request, response: Response): Promise<void> {
    const userId = await this.auth.optionalUserId(request.get('authorization'));
    const offer = requireOfferResult(await this.offers.findDetails(request.params.offerId, userId));
    this.ok(response, plainToInstance(OfferDetailsResponse, offer, RESPONSE_OPTIONS));
  }

  private async create(request: Request<ParamsDictionary, unknown, OfferRequestDto>, response: Response): Promise<void> {
    const author = await this.auth.userId(request.get('authorization'));
    const { postDate, ...fields } = request.body;
    const { _id } = await this.offers.create({ ...fields, postDate: new Date(postDate), author });
    const offer = requireOfferResult(await this.offers.findDetails(String(_id)));
    this.created(response, plainToInstance(OfferDetailsResponse, offer, RESPONSE_OPTIONS), `/offers/${_id}`);
  }

  private async update(request: Request<ParamsDictionary, unknown, Partial<OfferRequestDto>>, response: Response): Promise<void> {
    const userId = await this.auth.optionalUserId(request.get('authorization'));
    const { postDate, ...fields } = request.body;
    const dto = postDate === undefined ? fields : { ...fields, postDate: new Date(postDate) };
    const offer = requireOfferResult(await this.offers.updateById(request.params.offerId, dto, userId));
    this.ok(response, plainToInstance(OfferDetailsResponse, offer, RESPONSE_OPTIONS));
  }

  private async delete(request: Request, response: Response): Promise<void> {
    requireOfferResult(await this.offers.deleteById(request.params.offerId));
    this.noContent(response);
  }
}
