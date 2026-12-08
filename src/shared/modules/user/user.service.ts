import { randomBytes, scrypt, timingSafeEqual } from 'node:crypto';
import { promisify } from 'node:util';
import { inject, injectable } from 'inversify';
import mongoose from 'mongoose';
import type { Model } from 'mongoose';
import type { AvatarUpdate, UserServiceInterface } from './user-service.interface.js';
import type { CreateUserDto, LoginUserDto, RegisterUserDto, UpdateAvatarDto } from './user.dto.js';
import { DEFAULT_AVATAR_PATH, UserModelToken } from './user.model.js';
import type { UserDocument, UserEntity, UserProfile } from './user.model.js';

const deriveKey = promisify(scrypt);
const PASSWORD_KEY_LENGTH = 64;

function toProfile({ _id, name, email, avatarPath = DEFAULT_AVATAR_PATH, type }: UserDocument): UserProfile {
  return { _id, name, email, avatarPath, type };
}

@injectable()
export class UserService implements UserServiceInterface {
  constructor(@inject(UserModelToken) private readonly users: Model<UserEntity>) {}

  public findById(id: string): Promise<UserDocument | null> {
    return this.users.findById(id).exec();
  }

  public findByEmail(email: string): Promise<UserDocument | null> {
    return this.users.findOne({ email }).exec();
  }

  public async create(dto: CreateUserDto): Promise<UserDocument> {
    await this.users.init();
    return this.users.create(dto);
  }

  public async findOrCreate(dto: CreateUserDto): Promise<UserDocument> {
    const existing = await this.findByEmail(dto.email);
    if (existing) {
      return existing;
    }

    try {
      return await this.create(dto);
    } catch (error) {
      if (error instanceof mongoose.mongo.MongoServerError && error.code === 11000) {
        const concurrentUser = await this.findByEmail(dto.email);
        if (concurrentUser) {
          return concurrentUser;
        }
      }
      throw error;
    }
  }

  public async register({ password, ...user }: RegisterUserDto): Promise<UserProfile> {
    const salt = randomBytes(16).toString('hex');
    const key = await deriveKey(password, salt, PASSWORD_KEY_LENGTH) as Buffer;
    const registeredUser = await this.create({ ...user, passwordHash: `${salt}:${key.toString('hex')}` });
    return toProfile(registeredUser);
  }

  public async findByCredentials({ email, password }: LoginUserDto): Promise<UserProfile | null> {
    const user = await this.users.findOne({ email }).select('+passwordHash').exec();
    const [salt, hash] = user?.passwordHash?.split(':') ?? [];
    const key = await deriveKey(password, salt ?? '', PASSWORD_KEY_LENGTH) as Buffer;
    const storedKey = Buffer.from(hash ?? '', 'hex');

    if (!user || storedKey.length !== key.length || !timingSafeEqual(storedKey, key)) {
      return null;
    }

    return toProfile(user);
  }

  public async updateAvatar(id: string, { avatarPath }: UpdateAvatarDto): Promise<AvatarUpdate | null> {
    const user = await this.users.findByIdAndUpdate(id, { $set: { avatarPath } }).exec();
    return user ? {
      profile: { ...toProfile(user), avatarPath },
      previousAvatarPath: user.avatarPath,
    } : null;
  }
}
