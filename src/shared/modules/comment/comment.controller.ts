import { plainToInstance } from 'class-transformer';
import type { Request, Response } from 'express';
import type { ParamsDictionary } from 'express-serve-static-core';
import { inject, injectable } from 'inversify';
import { Authentication } from '../../../rest/authentication.js';
import { Controller } from '../../../rest/controller.js';
import { RESPONSE_OPTIONS } from '../../../rest/response-options.js';
import { ValidateBodyMiddleware } from '../../../rest/validate-body.middleware.js';
import { ValidateObjectIdMiddleware } from '../../../rest/validate-object-id.middleware.js';
import { offerNotFound } from '../offer/offer.http.js';
import type { CommentServiceInterface } from './comment-service.interface.js';
import { CreateCommentRequestDto } from './comment.dto.js';
import { CommentResponse } from './comment.response.js';
import { CommentService } from './comment.service.js';

@injectable()
export class CommentController extends Controller {
  constructor(
    @inject(CommentService) private readonly comments: CommentServiceInterface,
    @inject(Authentication) private readonly auth: Authentication,
  ) {
    super('/offers');
    const offerId = new ValidateObjectIdMiddleware('offerId');
    this.addRoute({ path: '/:offerId/comments', method: 'get', handler: this.index, middleware: [offerId] });
    this.addRoute({
      path: '/:offerId/comments', method: 'post', handler: this.create,
      middleware: [offerId, new ValidateBodyMiddleware(CreateCommentRequestDto)],
    });
  }

  private async index(request: Request, response: Response): Promise<void> {
    const comments = await this.comments.findByOfferId(request.params.offerId);
    if (!comments) {
      throw offerNotFound();
    }
    this.ok(response, plainToInstance(CommentResponse, comments, RESPONSE_OPTIONS));
  }

  private async create(request: Request<ParamsDictionary, unknown, CreateCommentRequestDto>, response: Response): Promise<void> {
    const author = await this.auth.userId(request.get('authorization'));
    const comment = await this.comments.create({ ...request.body, author, offer: request.params.offerId });
    if (!comment) {
      throw offerNotFound();
    }
    this.created(response, plainToInstance(CommentResponse, comment, RESPONSE_OPTIONS));
  }
}
