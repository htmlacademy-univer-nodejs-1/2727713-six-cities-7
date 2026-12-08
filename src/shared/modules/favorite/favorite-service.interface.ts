import type { OfferResult } from '../offer/offer.model.js';
import type { CreateFavoriteDto } from './favorite.dto.js';

export interface FavoriteServiceInterface {
  findByUserId(userId: string): Promise<OfferResult[]>;
  add(dto: CreateFavoriteDto): Promise<boolean>;
  remove(offerId: string, userId: string): Promise<boolean>;
}
