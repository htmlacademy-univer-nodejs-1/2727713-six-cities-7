import { model, Schema } from 'mongoose';
import type { Types } from 'mongoose';
import type { Comment } from '../../types/index.js';
import type { PublicUser } from '../user/user.model.js';

export type CommentEntity = Omit<Comment, 'author'> & {
  author: Types.ObjectId;
  offer: Types.ObjectId;
};

export type CommentWithAuthor = Omit<CommentEntity, 'author'> & {
  _id: Types.ObjectId;
  author: PublicUser | null;
};

export const CommentModelToken = Symbol('CommentModel');

const commentSchema = new Schema<CommentEntity>({
  text: { type: String, required: true },
  postDate: { type: Date, default: Date.now },
  rating: { type: Number, required: true },
  author: { type: Schema.Types.ObjectId, ref: 'User', required: true },
  offer: { type: Schema.Types.ObjectId, ref: 'Offer', required: true },
}, { collection: 'comments' });

commentSchema.index({ offer: 1, postDate: -1, _id: -1 });

export const CommentModel = model('Comment', commentSchema);
