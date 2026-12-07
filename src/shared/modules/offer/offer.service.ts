import { inject, injectable } from 'inversify';
import type { Model } from 'mongoose';
import type { OfferServiceInterface } from './offer-service.interface.js';
import { CreateOfferData, OfferDocument, OfferEntity, OfferModelToken } from './offer.model.js';

@injectable()
export class OfferService implements OfferServiceInterface {
  constructor(@inject(OfferModelToken) private readonly offers: Model<OfferEntity>) {}

  public findById(id: string): Promise<OfferDocument | null> {
    return this.offers.findById(id).exec();
  }

  public create(offer: CreateOfferData): Promise<OfferDocument> {
    return this.offers.create(offer);
  }
}
