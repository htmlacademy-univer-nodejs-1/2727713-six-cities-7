import { model, Schema } from 'mongoose';
import type { HydratedDocument } from 'mongoose';
import { User, UserType } from '../../types/index.js';

export type UserEntity = User & {
  passwordHash?: string;
  createdAt: Date;
  updatedAt: Date;
};

export type CreateUserData = Omit<UserEntity, 'createdAt' | 'updatedAt'>;
export type UserDocument = HydratedDocument<UserEntity>;
export const UserModelToken = Symbol('UserModel');

const userSchema = new Schema<UserEntity>({
  name: { type: String, required: true },
  email: { type: String, required: true, unique: true, lowercase: true, trim: true },
  avatarPath: String,
  type: { type: String, enum: Object.values(UserType), required: true },
  passwordHash: { type: String, select: false },
}, { collection: 'users', timestamps: true });

export const UserModel = model('User', userSchema);
