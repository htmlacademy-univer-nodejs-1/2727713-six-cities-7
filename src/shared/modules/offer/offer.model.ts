import { model, Schema } from 'mongoose';
import type { HydratedDocument, Types } from 'mongoose';
import { City, Good, Location, Offer, OfferType } from '../../types/index.js';
import type { PublicUser } from '../user/user.model.js';

export type OfferEntity = Omit<Offer, 'author' | 'isFavorite'> & {
  author: Types.ObjectId;
  createdAt: Date;
  updatedAt: Date;
};

export type OfferDocument = HydratedDocument<OfferEntity>;
export type OfferResult = OfferEntity & {
  _id: Types.ObjectId;
  commentsCount: number;
  isFavorite: boolean;
};
export type OfferDetails = Omit<OfferResult, 'author'> & {
  author: PublicUser | null;
};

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
  rating: { type: Number, required: true },
  type: { type: String, enum: Object.values(OfferType), required: true },
  bedrooms: { type: Number, required: true },
  maxAdults: { type: Number, required: true },
  price: { type: Number, required: true },
  goods: [{ type: String, enum: Object.values(Good) }],
  author: { type: Schema.Types.ObjectId, ref: 'User', required: true, immutable: true },
  location: { type: locationSchema, required: true },
}, { collection: 'offers', timestamps: true });

offerSchema.index({ postDate: -1, _id: -1 });
offerSchema.index({ city: 1, postDate: -1, _id: -1 });
offerSchema.index({ city: 1, isPremium: 1, postDate: -1, _id: -1 });

export const OfferModel = model('Offer', offerSchema);
