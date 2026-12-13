import { plainToInstance } from 'class-transformer';
import type { Request, Response } from 'express';
import type { ParamsDictionary } from 'express-serve-static-core';
import { inject, injectable } from 'inversify';
import { AuthenticateMiddleware, requireSession } from '../../../rest/authenticate.middleware.js';
import type { SessionResponse } from '../../../rest/authenticate.middleware.js';
import { Authentication } from '../../../rest/authentication.js';
import { Controller } from '../../../rest/controller.js';
import { DocumentExistsMiddleware } from '../../../rest/document-exists.middleware.js';
import { RESPONSE_OPTIONS } from '../../../rest/response-options.js';
import { ValidateBodyMiddleware } from '../../../rest/validate-body.middleware.js';
import { ValidateObjectIdMiddleware } from '../../../rest/validate-object-id.middleware.js';
import type { OfferServiceInterface } from '../offer/offer-service.interface.js';
import { offerNotFound, requireOfferResult } from '../offer/offer.http.js';
import { OfferService } from '../offer/offer.service.js';
import type { CommentServiceInterface } from './comment-service.interface.js';
import { CreateCommentRequestDto } from './comment.dto.js';
import { CommentResponse } from './comment.response.js';
import { CommentService } from './comment.service.js';

@injectable()
export class CommentController extends Controller {
  constructor(
    @inject(CommentService) private readonly comments: CommentServiceInterface,
    @inject(Authentication) auth: Authentication,
    @inject(OfferService) offers: OfferServiceInterface,
  ) {
    super('/offers');
    const offerId = new ValidateObjectIdMiddleware('offerId');
    const offerExists = new DocumentExistsMiddleware(offers, 'offerId', offerNotFound);
    this.addRoute({
      path: '/:offerId/comments', method: 'get', handler: this.index,
      middleware: [new AuthenticateMiddleware(auth, 'optional'), offerId, offerExists],
    });
    this.addRoute({
      path: '/:offerId/comments', method: 'post', handler: this.create,
      middleware: [new AuthenticateMiddleware(auth), offerId, new ValidateBodyMiddleware(CreateCommentRequestDto), offerExists],
    });
  }

  private async index(request: Request, response: Response): Promise<void> {
    const comments = await this.comments.findByOfferId(request.params.offerId);
    this.ok(response, plainToInstance(CommentResponse, comments, RESPONSE_OPTIONS));
  }

  private async create(request: Request<ParamsDictionary, unknown, CreateCommentRequestDto>, response: SessionResponse): Promise<void> {
    const { userId: author } = requireSession(response);
    const comment = requireOfferResult(await this.comments.create({ ...request.body, author, offer: request.params.offerId }));
    this.created(response, plainToInstance(CommentResponse, comment, RESPONSE_OPTIONS));
  }
}
