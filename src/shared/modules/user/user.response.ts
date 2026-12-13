import { Expose, Transform, Type } from 'class-transformer';
import { toStaticImageUrl } from '../../static-images.js';
import type { UserType } from '../../types/index.js';
import { DEFAULT_AVATAR_PATH } from './user.model.js';

export class PublicUserResponse {
  @Expose()
  @Transform(({ obj }) => String(obj._id), { toClassOnly: true })
  public id!: string;

  @Expose()
  public name!: string;

  @Expose()
  @Transform(({ value }) => toStaticImageUrl(value || DEFAULT_AVATAR_PATH), { toClassOnly: true })
  public avatarPath!: string;

  @Expose()
  public type!: UserType;
}

export class UserResponse extends PublicUserResponse {
  @Expose()
  public email!: string;
}

export class LoginResponse {
  @Expose()
  @Type(() => UserResponse)
  public user!: UserResponse;

  @Expose()
  public token!: string;
}
