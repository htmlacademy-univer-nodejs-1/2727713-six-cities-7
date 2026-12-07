import { model, Schema } from 'mongoose';
import type { HydratedDocument, Types } from 'mongoose';
import { City, Good, Location, Offer, OfferType } from '../../types/index.js';

export type OfferEntity = Omit<Offer, 'author'> & {
  author: Types.ObjectId;
  commentsCount: number;
  createdAt: Date;
  updatedAt: Date;
};

export type CreateOfferData = Omit<OfferEntity, 'commentsCount' | 'createdAt' | 'updatedAt'>;
export type OfferDocument = HydratedDocument<OfferEntity>;
export const OfferModelToken = Symbol('OfferModel');

const locationSchema = new Schema<Location>({
  latitude: { type: Number, required: true },
  longitude: { type: Number, required: true },
}, { _id: false });

const offerSchema = new Schema<OfferEntity>({
  title: { type: String, required: true },
  description: { type: String, required: true },
  postDate: { type: Date, required: true },
  city: { type: String, enum: Object.values(City), required: true },
  previewImage: { type: String, required: true },
  images: [String],
  isPremium: { type: Boolean, required: true },
  isFavorite: { type: Boolean, required: true },
  rating: { type: Number, required: true },
  type: { type: String, enum: Object.values(OfferType), required: true },
  bedrooms: { type: Number, required: true },
  maxAdults: { type: Number, required: true },
  price: { type: Number, required: true },
  goods: [{ type: String, enum: Object.values(Good) }],
  author: { type: Schema.Types.ObjectId, ref: 'User', required: true },
  location: { type: locationSchema, required: true },
  commentsCount: { type: Number, default: 0 },
}, { collection: 'offers', timestamps: true });

export const OfferModel = model('Offer', offerSchema);
