import type { Types } from 'mongoose';
import type { Offer } from '../../types/index.js';

type OfferFields = Omit<Offer, 'author' | 'isFavorite'>;

export type CreateOfferDto = OfferFields & {
  author: string | Types.ObjectId;
};

export type UpdateOfferDto = Partial<OfferFields>;
