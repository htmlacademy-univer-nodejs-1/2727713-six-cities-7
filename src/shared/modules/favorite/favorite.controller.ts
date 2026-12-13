import { plainToInstance } from 'class-transformer';
import type { Request } from 'express';
import { inject, injectable } from 'inversify';
import { AuthenticateMiddleware, requireSession } from '../../../rest/authenticate.middleware.js';
import type { SessionResponse } from '../../../rest/authenticate.middleware.js';
import { Authentication } from '../../../rest/authentication.js';
import { Controller } from '../../../rest/controller.js';
import { DocumentExistsMiddleware } from '../../../rest/document-exists.middleware.js';
import { RESPONSE_OPTIONS } from '../../../rest/response-options.js';
import { ValidateObjectIdMiddleware } from '../../../rest/validate-object-id.middleware.js';
import type { OfferServiceInterface } from '../offer/offer-service.interface.js';
import { offerNotFound, requireOfferResult } from '../offer/offer.http.js';
import { OfferSummaryResponse } from '../offer/offer.response.js';
import { OfferService } from '../offer/offer.service.js';
import type { FavoriteServiceInterface } from './favorite-service.interface.js';
import { FavoriteService } from './favorite.service.js';

@injectable()
export class FavoriteController extends Controller {
  constructor(
    @inject(FavoriteService) private readonly favorites: FavoriteServiceInterface,
    @inject(Authentication) auth: Authentication,
    @inject(OfferService) offers: OfferServiceInterface,
  ) {
    super('/favorites');
    const authenticated = new AuthenticateMiddleware(auth);
    const offerId = new ValidateObjectIdMiddleware('offerId');
    const offerExists = new DocumentExistsMiddleware(offers, 'offerId', offerNotFound);
    this.addRoute({ path: '/', method: 'get', handler: this.index, middleware: [authenticated] });
    this.addRoute({ path: '/:offerId', method: 'put', handler: this.create, middleware: [authenticated, offerId, offerExists] });
    this.addRoute({ path: '/:offerId', method: 'delete', handler: this.delete, middleware: [authenticated, offerId, offerExists] });
  }

  private async index(_request: Request, response: SessionResponse): Promise<void> {
    const { userId } = requireSession(response);
    const offers = await this.favorites.findByUserId(userId);
    this.ok(response, plainToInstance(OfferSummaryResponse, offers, RESPONSE_OPTIONS));
  }

  private async create(request: Request, response: SessionResponse): Promise<void> {
    const { userId } = requireSession(response);
    requireOfferResult(await this.favorites.add({ offer: request.params.offerId, user: userId }));
    this.noContent(response);
  }

  private async delete(request: Request, response: SessionResponse): Promise<void> {
    const { userId } = requireSession(response);
    await this.favorites.remove(request.params.offerId, userId);
    this.noContent(response);
  }
}
