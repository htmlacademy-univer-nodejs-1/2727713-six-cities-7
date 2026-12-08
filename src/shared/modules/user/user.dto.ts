import type { User } from '../../types/index.js';

export type CreateUserDto = User & {
  passwordHash?: string;
};

export type RegisterUserDto = User & {
  password: string;
};

export type LoginUserDto = {
  email: string;
  password: string;
};

export type UpdateAvatarDto = {
  avatarPath: string;
};
