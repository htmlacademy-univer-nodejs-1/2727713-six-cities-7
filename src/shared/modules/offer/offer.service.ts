import { inject, injectable } from 'inversify';
import type { Model, Types } from 'mongoose';
import type { City } from '../../types/index.js';
import { CommentModelToken } from '../comment/comment.model.js';
import type { CommentEntity } from '../comment/comment.model.js';
import { FavoriteModelToken } from '../favorite/favorite.model.js';
import type { FavoriteEntity } from '../favorite/favorite.model.js';
import { PUBLIC_USER_FIELDS } from '../user/user.model.js';
import type { PublicUser } from '../user/user.model.js';
import type { OfferListOptions, OfferMutationResult, OfferServiceInterface } from './offer-service.interface.js';
import type { CreateOfferDto, UpdateOfferDto } from './offer.dto.js';
import { OfferModelToken } from './offer.model.js';
import type { OfferDetails, OfferEntity, OfferResult } from './offer.model.js';

const OFFER_LIST_LIMIT = 60;
const PREMIUM_OFFER_LIMIT = 3;
const NEWEST_FIRST = { postDate: -1, _id: -1 } as const;

type CommentStats = {
  _id: Types.ObjectId;
  commentsCount: number;
  rating: number;
};
type OfferWithoutStats = Omit<OfferDetails, 'commentsCount' | 'isFavorite'>;

@injectable()
export class OfferService implements OfferServiceInterface {
  constructor(
    @inject(OfferModelToken) private readonly offers: Model<OfferEntity>,
    @inject(CommentModelToken) private readonly comments: Model<CommentEntity>,
    @inject(FavoriteModelToken) private readonly favorites: Model<FavoriteEntity>,
  ) {}

  public async find({ city, limit = OFFER_LIST_LIMIT, userId }: OfferListOptions = {}): Promise<OfferResult[]> {
    const offers = await this.offers.find(city ? { city } : {}).sort(NEWEST_FIRST).limit(limit).lean().exec();
    return this.withStats(offers, userId);
  }

  public async exists(id: string): Promise<boolean> {
    return !!await this.offers.exists({ _id: id }).exec();
  }

  public async findById(id: string, userId?: string): Promise<OfferResult | null> {
    const offer = await this.offers.findById(id).lean().exec();
    return offer ? (await this.withStats([offer], userId))[0] : null;
  }

  public async findDetails(id: string, userId?: string): Promise<OfferDetails | null> {
    const offer = await this.offers.findById(id)
      .populate<{ author: PublicUser | null }>('author', PUBLIC_USER_FIELDS)
      .exec();
    return offer ? (await this.withStats([offer.toObject<OfferWithoutStats>()], userId))[0] : null;
  }

  public async findPremium(city: City, userId?: string): Promise<OfferResult[]> {
    const offers = await this.offers.find({ city, isPremium: true })
      .sort(NEWEST_FIRST)
      .limit(PREMIUM_OFFER_LIMIT)
      .lean()
      .exec();
    return this.withStats(offers, userId);
  }

  public async findByIds(ids: Types.ObjectId[], userId: string): Promise<OfferResult[]> {
    const offers = await this.offers.find({ _id: { $in: ids } }).sort(NEWEST_FIRST).lean().exec();
    return this.withStats(offers, userId);
  }

  public async create(dto: CreateOfferDto): Promise<OfferResult> {
    const offer = await this.offers.create(dto);
    return { ...offer.toObject(), commentsCount: 0, isFavorite: false };
  }

  public async updateById(id: string, dto: UpdateOfferDto, userId: string): Promise<OfferMutationResult<OfferDetails>> {
    const offer = await this.offers.findOneAndUpdate(
      { _id: id, author: userId },
      { $set: dto },
      { new: true },
    ).populate<{ author: PublicUser | null }>('author', PUBLIC_USER_FIELDS).exec();

    if (!offer) {
      return await this.exists(id) ? 'forbidden' : null;
    }

    return (await this.withStats([offer.toObject<OfferWithoutStats>()], userId))[0];
  }

  public async deleteById(id: string, userId: string): Promise<OfferMutationResult<true>> {
    const offer = await this.offers.findOneAndDelete({ _id: id, author: userId }).exec();
    if (!offer) {
      return await this.exists(id) ? 'forbidden' : null;
    }

    await Promise.all([
      this.comments.deleteMany({ offer: id }).exec(),
      this.favorites.deleteMany({ offer: id }).exec(),
    ]);
    return true;
  }

  private async withStats<T extends { _id: Types.ObjectId; rating: number }>(
    offers: T[],
    userId?: string,
  ): Promise<(T & { commentsCount: number; isFavorite: boolean })[]> {
    if (!offers.length) {
      return [];
    }

    const offerIds = offers.map(({ _id }) => _id);
    const [stats, favorites] = await Promise.all([
      this.comments.aggregate<CommentStats>([
        { $match: { offer: { $in: offerIds } } },
        { $group: { _id: '$offer', commentsCount: { $sum: 1 }, rating: { $avg: '$rating' } } },
      ]).exec(),
      userId
        ? this.favorites.find({ user: userId, offer: { $in: offerIds } }).select('offer -_id').lean().exec()
        : [],
    ]);

    const statsByOffer = new Map(stats.map((item) => [item._id.toString(), item]));
    const favoriteIds = new Set(favorites.map(({ offer }) => offer.toString()));

    return offers.map((offer) => {
      const id = offer._id.toString();
      const statsForOffer = statsByOffer.get(id);
      return {
        ...offer,
        commentsCount: statsForOffer?.commentsCount ?? 0,
        rating: statsForOffer ? Math.round(statsForOffer.rating * 10) / 10 : offer.rating,
        isFavorite: favoriteIds.has(id),
      };
    });
  }
}
