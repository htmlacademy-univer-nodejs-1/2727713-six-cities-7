import { inject, injectable } from 'inversify';
import mongoose from 'mongoose';
import type { Model } from 'mongoose';
import type { OfferServiceInterface } from '../offer/offer-service.interface.js';
import type { OfferResult } from '../offer/offer.model.js';
import { OfferService } from '../offer/offer.service.js';
import type { FavoriteServiceInterface } from './favorite-service.interface.js';
import type { CreateFavoriteDto } from './favorite.dto.js';
import { FavoriteModelToken } from './favorite.model.js';
import type { FavoriteEntity } from './favorite.model.js';

@injectable()
export class FavoriteService implements FavoriteServiceInterface {
  constructor(
    @inject(FavoriteModelToken) private readonly favorites: Model<FavoriteEntity>,
    @inject(OfferService) private readonly offerService: OfferServiceInterface,
  ) {}

  public async findByUserId(userId: string): Promise<OfferResult[]> {
    const favorites = await this.favorites.find({ user: userId }).select('offer -_id').lean().exec();
    return this.offerService.findByIds(favorites.map(({ offer }) => offer), userId);
  }

  public async add({ offer, user }: CreateFavoriteDto): Promise<boolean> {
    await this.favorites.init();
    try {
      await this.favorites.updateOne({ offer, user }, { $setOnInsert: { offer, user } }, { upsert: true }).exec();
    } catch (error) {
      if (!(error instanceof mongoose.mongo.MongoServerError) || error.code !== 11000) {
        throw error;
      }
    }

    // Удаление объявления могло завершиться между проверкой и вставкой.
    if (!await this.offerService.exists(offer)) {
      await this.favorites.deleteOne({ offer, user }).exec();
      return false;
    }

    return true;
  }

  public async remove(offerId: string, userId: string): Promise<void> {
    await this.favorites.deleteOne({ offer: offerId, user: userId }).exec();
  }
}
