import type { CreateUserDto, LoginUserDto, RegisterUserDto, UpdateAvatarDto } from './user.dto.js';
import type { UserDocument, UserProfile } from './user.model.js';

export type AvatarUpdate = {
  profile: UserProfile;
  previousAvatarPath?: string;
};

export interface UserServiceInterface {
  findById(id: string): Promise<UserDocument | null>;
  findByEmail(email: string): Promise<UserDocument | null>;
  create(dto: CreateUserDto): Promise<UserDocument>;
  findOrCreate(dto: CreateUserDto): Promise<UserDocument>;
  register(dto: RegisterUserDto): Promise<UserProfile>;
  findByCredentials(dto: LoginUserDto): Promise<UserProfile | null>;
  updateAvatar(id: string, dto: UpdateAvatarDto): Promise<AvatarUpdate | null>;
}
