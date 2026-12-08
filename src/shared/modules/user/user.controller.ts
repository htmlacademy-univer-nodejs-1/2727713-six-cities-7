import { plainToInstance } from 'class-transformer';
import type { Request, Response } from 'express';
import type { ParamsDictionary } from 'express-serve-static-core';
import { StatusCodes } from 'http-status-codes';
import { inject, injectable } from 'inversify';
import mongoose from 'mongoose';
import { Authentication } from '../../../rest/authentication.js';
import { AvatarStorage } from '../../../rest/avatar-storage.js';
import { Controller } from '../../../rest/controller.js';
import { HttpError, unauthorized } from '../../../rest/http-error.js';
import { RESPONSE_OPTIONS } from '../../../rest/response-options.js';
import type { UserServiceInterface } from './user-service.interface.js';
import type { LoginUserDto, RegisterUserDto } from './user.dto.js';
import type { UserProfile } from './user.model.js';
import { LoginResponse, UserResponse } from './user.response.js';
import { UserService } from './user.service.js';

type RegisterRequestBody = Omit<RegisterUserDto, 'avatarPath'>;

function credentials({ email, password }: LoginUserDto): LoginUserDto {
  if (typeof email !== 'string' || typeof password !== 'string') {
    throw new HttpError(StatusCodes.BAD_REQUEST, 'Передайте email и пароль.');
  }
  return { email, password };
}

@injectable()
export class UserController extends Controller {
  constructor(
    @inject(UserService) private readonly users: UserServiceInterface,
    @inject(Authentication) private readonly auth: Authentication,
    @inject(AvatarStorage) private readonly avatars: AvatarStorage,
  ) {
    super('/users');
    this.addRoute({ path: '/register', method: 'post', handler: this.register });
    this.addRoute({ path: '/login', method: 'post', handler: this.login });
    this.addRoute({ path: '/login', method: 'get', handler: this.profile });
    this.addRoute({ path: '/logout', method: 'post', handler: this.logout });
    this.addRoute({ path: '/me/avatar', method: 'put', handler: this.uploadAvatar });
  }

  private async register(request: Request<ParamsDictionary, unknown, RegisterRequestBody>, response: Response): Promise<void> {
    if (await this.auth.identify(request.get('authorization'))) {
      throw new HttpError(StatusCodes.FORBIDDEN, 'Регистрация доступна только анонимным клиентам.');
    }

    const avatarPath = await this.avatars.upload(request, response);
    let user: UserProfile;
    try {
      const { name, type } = request.body;
      user = await this.users.register({ ...credentials(request.body), name, type, avatarPath });
    } catch (error) {
      await this.avatars.remove(avatarPath);
      if (error instanceof mongoose.mongo.MongoServerError && error.code === 11000) {
        throw new HttpError(StatusCodes.CONFLICT, 'Пользователь с таким email уже существует.');
      }
      throw error;
    }
    this.created(response, plainToInstance(UserResponse, user, RESPONSE_OPTIONS));
  }

  private async login(request: Request<ParamsDictionary, unknown, LoginUserDto>, response: Response): Promise<void> {
    const user = await this.users.findByCredentials(credentials(request.body));
    if (!user) {
      throw unauthorized('Неверный email или пароль.');
    }
    const token = await this.auth.issueToken(String(user._id));
    this.ok(response, plainToInstance(LoginResponse, { user, token }, RESPONSE_OPTIONS));
  }

  private async profile(request: Request, response: Response): Promise<void> {
    const { userId } = await this.auth.require(request.get('authorization'));
    const user = await this.users.findById(userId);
    if (!user) {
      throw unauthorized();
    }
    this.ok(response, plainToInstance(UserResponse, user.toObject(), RESPONSE_OPTIONS));
  }

  private async logout(request: Request, response: Response): Promise<void> {
    const session = await this.auth.require(request.get('authorization'));
    await this.auth.revoke(session);
    this.noContent(response);
  }

  private async uploadAvatar(request: Request, response: Response): Promise<void> {
    const { userId } = await this.auth.require(request.get('authorization'));
    const avatarPath = await this.avatars.upload(request, response);
    if (!avatarPath) {
      throw new HttpError(StatusCodes.BAD_REQUEST, 'Передайте файл аватара.');
    }

    const updated = await this.users.updateAvatar(userId, { avatarPath }).catch(async (error: unknown) => {
      await this.avatars.remove(avatarPath);
      throw error;
    });
    if (!updated) {
      await this.avatars.remove(avatarPath);
      throw unauthorized();
    }

    await this.avatars.remove(updated.previousAvatarPath);
    this.ok(response, plainToInstance(UserResponse, updated.profile, RESPONSE_OPTIONS));
  }
}
