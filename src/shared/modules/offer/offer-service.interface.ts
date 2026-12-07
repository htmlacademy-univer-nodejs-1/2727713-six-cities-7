import type { CreateOfferData, OfferDocument } from './offer.model.js';

export interface OfferServiceInterface {
  findById(id: string): Promise<OfferDocument | null>;
  create(offer: CreateOfferData): Promise<OfferDocument>;
}
