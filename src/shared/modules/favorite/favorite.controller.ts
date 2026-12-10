import { plainToInstance } from 'class-transformer';
import type { Request, Response } from 'express';
import { inject, injectable } from 'inversify';
import { Authentication } from '../../../rest/authentication.js';
import { Controller } from '../../../rest/controller.js';
import { RESPONSE_OPTIONS } from '../../../rest/response-options.js';
import { ValidateObjectIdMiddleware } from '../../../rest/validate-object-id.middleware.js';
import { offerNotFound } from '../offer/offer.http.js';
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
    const offerId = new ValidateObjectIdMiddleware('offerId');
    this.addRoute({ path: '/', method: 'get', handler: this.index });
    this.addRoute({ path: '/:offerId', method: 'put', handler: this.create, middleware: [offerId] });
    this.addRoute({ path: '/:offerId', method: 'delete', handler: this.delete, middleware: [offerId] });
  }

  private async index(request: Request, response: Response): Promise<void> {
    const userId = await this.auth.userId(request.get('authorization'));
    const offers = await this.favorites.findByUserId(userId);
    this.ok(response, plainToInstance(OfferSummaryResponse, offers, RESPONSE_OPTIONS));
  }

  private async create(request: Request, response: Response): Promise<void> {
    const userId = await this.auth.userId(request.get('authorization'));
    if (!await this.favorites.add({ offer: request.params.offerId, user: userId })) {
      throw offerNotFound();
    }
    this.noContent(response);
  }

  private async delete(request: Request, response: Response): Promise<void> {
    const userId = await this.auth.userId(request.get('authorization'));
    if (!await this.favorites.remove(request.params.offerId, userId)) {
      throw offerNotFound();
    }
    this.noContent(response);
  }
}
