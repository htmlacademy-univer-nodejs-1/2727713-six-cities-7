import { inject, injectable } from 'inversify';
import mongoose from 'mongoose';
import type { Model } from 'mongoose';
import type { UserServiceInterface } from './user-service.interface.js';
import { CreateUserData, UserDocument, UserEntity, UserModelToken } from './user.model.js';

@injectable()
export class UserService implements UserServiceInterface {
  constructor(@inject(UserModelToken) private readonly users: Model<UserEntity>) {}

  public findById(id: string): Promise<UserDocument | null> {
    return this.users.findById(id).exec();
  }

  public findByEmail(email: string): Promise<UserDocument | null> {
    return this.users.findOne({ email }).exec();
  }

  public async create(user: CreateUserData): Promise<UserDocument> {
    await this.users.init();
    return this.users.create(user);
  }

  public async findOrCreate(user: CreateUserData): Promise<UserDocument> {
    const existing = await this.findByEmail(user.email);
    if (existing) {
      return existing;
    }

    try {
      return await this.create(user);
    } catch (error) {
      if (error instanceof mongoose.mongo.MongoServerError && error.code === 11000) {
        const concurrentUser = await this.findByEmail(user.email);
        if (concurrentUser) {
          return concurrentUser;
        }
      }
      throw error;
    }
  }
}
