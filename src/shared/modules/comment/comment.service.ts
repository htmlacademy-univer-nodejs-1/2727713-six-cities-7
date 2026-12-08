import { inject, injectable } from 'inversify';
import type { Model } from 'mongoose';
import { OfferModelToken } from '../offer/offer.model.js';
import type { OfferEntity } from '../offer/offer.model.js';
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
    @inject(OfferModelToken) private readonly offers: Model<OfferEntity>,
  ) {}

  public async create({ offer, author, text, rating }: CreateCommentDto): Promise<CommentWithAuthor | null> {
    if (!await this.offers.exists({ _id: offer }).exec()) {
      return null;
    }

    const comment = await this.comments.create({ offer, author, text, rating });

    // Удаление объявления могло завершиться между проверкой и вставкой.
    if (!await this.offers.exists({ _id: offer }).exec()) {
      await comment.deleteOne();
      return null;
    }

    const populatedComment = await comment.populate<{ author: PublicUser | null }>('author', PUBLIC_USER_FIELDS);
    return populatedComment.toObject<CommentWithAuthor>();
  }

  public async findByOfferId(offerId: string): Promise<CommentWithAuthor[] | null> {
    if (!await this.offers.exists({ _id: offerId }).exec()) {
      return null;
    }

    const comments = await this.comments.find({ offer: offerId })
      .sort({ postDate: -1, _id: -1 })
      .limit(COMMENT_LIST_LIMIT)
      .populate<{ author: PublicUser | null }>('author', PUBLIC_USER_FIELDS)
      .exec();
    return comments.map((comment) => comment.toObject<CommentWithAuthor>());
  }
}
