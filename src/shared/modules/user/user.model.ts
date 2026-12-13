import { model, Schema } from 'mongoose';
import type { HydratedDocument, Types } from 'mongoose';
import { STATIC_IMAGE_URL_PREFIX } from '../../static-images.js';
import { User, UserType } from '../../types/index.js';

export type UserEntity = User & {
  passwordHash?: string;
  createdAt: Date;
  updatedAt: Date;
};

export type UserDocument = HydratedDocument<UserEntity>;
export type PublicUser = Pick<User, 'name' | 'type'> & {
  _id: Types.ObjectId;
  avatarPath: string;
};
export type UserProfile = PublicUser & Pick<User, 'email'>;

export const DEFAULT_AVATAR_PATH = `${STATIC_IMAGE_URL_PREFIX}/avatar.svg`;
export const GUEST_EMAIL = 'guest@six-cities.invalid';
export const PUBLIC_USER_FIELDS = 'name avatarPath type';
export const UserModelToken = Symbol('UserModel');

const userSchema = new Schema<UserEntity>({
  name: { type: String, required: true },
  email: { type: String, required: true, unique: true, lowercase: true, trim: true },
  avatarPath: { type: String, default: DEFAULT_AVATAR_PATH },
  type: { type: String, enum: Object.values(UserType), required: true },
  passwordHash: { type: String, select: false },
}, { collection: 'users', timestamps: true });

export const UserModel = model('User', userSchema);
