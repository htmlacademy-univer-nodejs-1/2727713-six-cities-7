import type { CreateUserData, UserDocument } from './user.model.js';

export interface UserServiceInterface {
  findById(id: string): Promise<UserDocument | null>;
  findByEmail(email: string): Promise<UserDocument | null>;
  create(user: CreateUserData): Promise<UserDocument>;
  findOrCreate(user: CreateUserData): Promise<UserDocument>;
}
