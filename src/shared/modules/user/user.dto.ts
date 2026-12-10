import { Expose, Transform } from 'class-transformer';
import { IsEmail, IsEnum, IsString, Length, NotEquals } from 'class-validator';
import { UserType } from '../../types/index.js';
import type { User } from '../../types/index.js';
import { GUEST_EMAIL } from './user.model.js';

export type CreateUserDto = User & {
  passwordHash?: string;
};

export class LoginUserDto {
  @Expose()
  @Transform(({ value }) => typeof value === 'string' ? value.toLowerCase() : value)
  @IsEmail()
  public email!: string;

  @Expose()
  @IsString()
  @Length(6, 12)
  public password!: string;
}

export class RegisterUserRequestDto extends LoginUserDto {
  @IsEmail()
  @NotEquals(GUEST_EMAIL)
  public declare email: string;

  @Expose()
  @IsString()
  @Length(1, 15)
  public name!: string;

  @Expose()
  @IsEnum(UserType)
  public type!: UserType;
}

export type RegisterUserDto = RegisterUserRequestDto & Pick<User, 'avatarPath'>;

export class AvatarRequestDto {}

export type UpdateAvatarDto = {
  avatarPath: string;
};
