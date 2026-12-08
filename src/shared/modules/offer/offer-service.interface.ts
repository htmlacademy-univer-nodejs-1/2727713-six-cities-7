import type { Types } from 'mongoose';
import type { City } from '../../types/index.js';
import type { CreateOfferDto, UpdateOfferDto } from './offer.dto.js';
import type { OfferDetails, OfferResult } from './offer.model.js';

export type OfferListOptions = {
  city?: City;
  limit?: number;
  userId?: string;
};

export interface OfferServiceInterface {
  find(options?: OfferListOptions): Promise<OfferResult[]>;
  findById(id: string, userId?: string): Promise<OfferResult | null>;
  findDetails(id: string, userId?: string): Promise<OfferDetails | null>;
  findPremium(city: City, userId?: string): Promise<OfferResult[]>;
  findByIds(ids: Types.ObjectId[], userId: string): Promise<OfferResult[]>;
  create(dto: CreateOfferDto): Promise<OfferResult>;
  updateById(id: string, authorId: string, dto: UpdateOfferDto): Promise<OfferDetails | null>;
  deleteById(id: string, authorId: string): Promise<boolean>;
}
