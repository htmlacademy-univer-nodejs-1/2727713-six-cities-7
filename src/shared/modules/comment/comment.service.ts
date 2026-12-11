import { inject, injectable } from 'inversify';
import type { Model } from 'mongoose';
import type { OfferServiceInterface } from '../offer/offer-service.interface.js';
import { OfferService } from '../offer/offer.service.js';
import { PUBLIC_USER_FIELDS } from '../user/user.model.js';
import type { PublicUser } from '../user/user.model.js';
import type { CommentServiceInterface } from './comment-service.interface.js';
import type { CreateCommentDto } from './comment.dto.js';
import { CommentModelToken } from './comment.model.js';
import type { CommentEntity, CommentWithAuthor } from './comment.model.js';

const COMMENT_LIST_LIMIT = 50;

@injectable()
export class CommentService implements CommentServiceInterface {
  constructor(
    @inject(CommentModelToken) private readonly comments: Model<CommentEntity>,
    @inject(OfferService) private readonly offers: OfferServiceInterface,
  ) {}

  public async create({ offer, author, text, rating }: CreateCommentDto): Promise<CommentWithAuthor | null> {
    const comment = await this.comments.create({ offer, author, text, rating });

    // Удаление объявления могло завершиться между проверкой и вставкой.
    if (!await this.offers.exists(offer)) {
      await comment.deleteOne();
      return null;
    }

    const populatedComment = await comment.populate<{ author: PublicUser | null }>('author', PUBLIC_USER_FIELDS);
    return populatedComment.toObject<CommentWithAuthor>();
  }

  public async findByOfferId(offerId: string): Promise<CommentWithAuthor[]> {
    const comments = await this.comments.find({ offer: offerId })
      .sort({ postDate: -1, _id: -1 })
      .limit(COMMENT_LIST_LIMIT)
      .populate<{ author: PublicUser | null }>('author', PUBLIC_USER_FIELDS)
      .exec();
    return comments.map((comment) => comment.toObject<CommentWithAuthor>());
  }
}
