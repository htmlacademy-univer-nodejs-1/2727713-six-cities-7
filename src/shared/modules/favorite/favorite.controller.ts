import { plainToInstance } from 'class-transformer';
import type { Request, Response } from 'express';
import { inject, injectable } from 'inversify';
import { Authentication } from '../../../rest/authentication.js';
import { Controller } from '../../../rest/controller.js';
import { RESPONSE_OPTIONS } from '../../../rest/response-options.js';
import { offerNotFound, parseOfferId } from '../offer/offer.http.js';
import { OfferSummaryResponse } from '../offer/offer.response.js';
import type { FavoriteServiceInterface } from './favorite-service.interface.js';
import { FavoriteService } from './favorite.service.js';

@injectable()
export class FavoriteController extends Controller {
  constructor(
    @inject(FavoriteService) private readonly favorites: FavoriteServiceInterface,
    @inject(Authentication) private readonly auth: Authentication,
  ) {
    super('/favorites');
    this.addRoute({ path: '/', method: 'get', handler: this.list });
    this.addRoute({ path: '/:offerId', method: 'put', handler: this.add });
    this.addRoute({ path: '/:offerId', method: 'delete', handler: this.remove });
  }

  private async list(request: Request, response: Response): Promise<void> {
    const { userId } = await this.auth.require(request.get('authorization'));
    const offers = await this.favorites.findByUserId(userId);
    this.ok(response, plainToInstance(OfferSummaryResponse, offers, RESPONSE_OPTIONS));
  }

  private async add(request: Request, response: Response): Promise<void> {
    const { userId } = await this.auth.require(request.get('authorization'));
    if (!await this.favorites.add({ offer: parseOfferId(request.params.offerId), user: userId })) {
      throw offerNotFound();
    }
    this.noContent(response);
  }

  private async remove(request: Request, response: Response): Promise<void> {
    const { userId } = await this.auth.require(request.get('authorization'));
    if (!await this.favorites.remove(parseOfferId(request.params.offerId), userId)) {
      throw offerNotFound();
    }
    this.noContent(response);
  }
}
