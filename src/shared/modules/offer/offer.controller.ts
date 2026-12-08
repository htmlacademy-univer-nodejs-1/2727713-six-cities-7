import { plainToInstance } from 'class-transformer';
import type { Request, Response } from 'express';
import type { ParamsDictionary } from 'express-serve-static-core';
import { StatusCodes } from 'http-status-codes';
import { inject, injectable } from 'inversify';
import { Authentication } from '../../../rest/authentication.js';
import { Controller } from '../../../rest/controller.js';
import { HttpError } from '../../../rest/http-error.js';
import { RESPONSE_OPTIONS } from '../../../rest/response-options.js';
import { City } from '../../types/index.js';
import type { OfferServiceInterface } from './offer-service.interface.js';
import { offerNotFound, parseOfferId } from './offer.http.js';
import { OfferRequestDto } from './offer.request.js';
import type { CreateOfferRequestBody, UpdateOfferRequestBody } from './offer.request.js';
import { OfferDetailsResponse, OfferSummaryResponse } from './offer.response.js';
import { OfferService } from './offer.service.js';

const REQUEST_OPTIONS = { excludeExtraneousValues: true, exposeUnsetFields: false };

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
    this.addRoute({ path: '/', method: 'get', handler: this.list });
    this.addRoute({ path: '/', method: 'post', handler: this.create });
    this.addRoute({ path: '/premium/:city', method: 'get', handler: this.premium });
    this.addRoute({ path: '/:offerId', method: 'get', handler: this.details });
    this.addRoute({ path: '/:offerId', method: 'patch', handler: this.update });
    this.addRoute({ path: '/:offerId', method: 'delete', handler: this.delete });
  }

  private async list(request: Request, response: Response): Promise<void> {
    const userId = await this.auth.optionalUserId(request.get('authorization'));
    const { city, limit } = request.query;
    const offers = await this.offers.find({
      userId,
      city: city === undefined ? undefined : parseCity(city),
      limit: limit === undefined ? undefined : parseLimit(limit),
    });
    this.ok(response, plainToInstance(OfferSummaryResponse, offers, RESPONSE_OPTIONS));
  }

  private async premium(request: Request, response: Response): Promise<void> {
    const userId = await this.auth.optionalUserId(request.get('authorization'));
    const offers = await this.offers.findPremium(parseCity(request.params.city), userId);
    this.ok(response, plainToInstance(OfferSummaryResponse, offers, RESPONSE_OPTIONS));
  }

  private async details(request: Request, response: Response): Promise<void> {
    const userId = await this.auth.optionalUserId(request.get('authorization'));
    const offer = await this.offers.findDetails(parseOfferId(request.params.offerId), userId);
    if (!offer) {
      throw offerNotFound();
    }
    this.ok(response, plainToInstance(OfferDetailsResponse, offer, RESPONSE_OPTIONS));
  }

  private async create(request: Request<ParamsDictionary, unknown, CreateOfferRequestBody>, response: Response): Promise<void> {
    const { userId } = await this.auth.require(request.get('authorization'));
    const dto = plainToInstance(OfferRequestDto, request.body, REQUEST_OPTIONS);
    const { _id } = await this.offers.create({ ...dto, author: userId });
    const offer = await this.offers.findDetails(String(_id), userId);
    if (!offer) {
      throw offerNotFound();
    }
    this.created(response, plainToInstance(OfferDetailsResponse, offer, RESPONSE_OPTIONS), `/offers/${_id}`);
  }

  private async update(request: Request<ParamsDictionary, unknown, UpdateOfferRequestBody>, response: Response): Promise<void> {
    const { userId } = await this.auth.require(request.get('authorization'));
    const offerId = parseOfferId(request.params.offerId);
    const dto = plainToInstance(OfferRequestDto, request.body, REQUEST_OPTIONS);
    if (!Object.keys(dto).length) {
      throw new HttpError(StatusCodes.BAD_REQUEST, 'Передайте хотя бы одно поле предложения.');
    }
    const offer = await this.offers.updateById(offerId, userId, dto);
    if (!offer) {
      return this.rejectWrite(offerId);
    }
    this.ok(response, plainToInstance(OfferDetailsResponse, offer, RESPONSE_OPTIONS));
  }

  private async delete(request: Request, response: Response): Promise<void> {
    const { userId } = await this.auth.require(request.get('authorization'));
    const offerId = parseOfferId(request.params.offerId);
    if (!await this.offers.deleteById(offerId, userId)) {
      return this.rejectWrite(offerId);
    }
    this.noContent(response);
  }

  private async rejectWrite(offerId: string): Promise<never> {
    if (!await this.offers.findById(offerId)) {
      throw offerNotFound();
    }
    throw new HttpError(StatusCodes.FORBIDDEN, 'Действие разрешено только автору предложения.');
  }
}
