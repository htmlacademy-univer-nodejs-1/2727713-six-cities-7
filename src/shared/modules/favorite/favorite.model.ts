import { model, Schema } from 'mongoose';
import type { Types } from 'mongoose';

export type FavoriteEntity = {
  user: Types.ObjectId;
  offer: Types.ObjectId;
};

export const FavoriteModelToken = Symbol('FavoriteModel');

const favoriteSchema = new Schema<FavoriteEntity>({
  user: { type: Schema.Types.ObjectId, ref: 'User', required: true },
  offer: { type: Schema.Types.ObjectId, ref: 'Offer', required: true, index: true },
}, { collection: 'favorites' });

favoriteSchema.index({ user: 1, offer: 1 }, { unique: true });

export const FavoriteModel = model('Favorite', favoriteSchema);
