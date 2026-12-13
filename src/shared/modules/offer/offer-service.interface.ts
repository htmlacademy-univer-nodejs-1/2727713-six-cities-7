import type { Types } from 'mongoose';
import type { DocumentExists } from '../../libs/database/document-exists.interface.js';
import type { City } from '../../types/index.js';
import type { CreateOfferDto, UpdateOfferDto } from './offer.dto.js';
import type { OfferDetails, OfferResult } from './offer.model.js';

export type OfferListOptions = {
  city?: City;
  limit?: number;
  userId?: string;
};

export type OfferMutationResult<T> = T | 'forbidden' | null;

export interface OfferServiceInterface extends DocumentExists {
  find(options?: OfferListOptions): Promise<OfferResult[]>;
  findById(id: string, userId?: string): Promise<OfferResult | null>;
  findDetails(id: string, userId?: string): Promise<OfferDetails | null>;
  findPremium(city: City, userId?: string): Promise<OfferResult[]>;
  findByIds(ids: Types.ObjectId[], userId: string): Promise<OfferResult[]>;
  create(dto: CreateOfferDto): Promise<OfferResult>;
  updateById(id: string, dto: UpdateOfferDto, userId: string): Promise<OfferMutationResult<OfferDetails>>;
  deleteById(id: string, userId: string): Promise<OfferMutationResult<true>>;
}
