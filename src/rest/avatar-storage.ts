import { randomUUID } from 'node:crypto';
import { mkdir, open, rename, rm } from 'node:fs/promises';
import { join, resolve } from 'node:path';
import type { NextFunction, Request, RequestHandler, Response } from 'express';
import { StatusCodes } from 'http-status-codes';
import { inject, injectable } from 'inversify';
import multer from 'multer';
import { Config } from '../shared/libs/config/config.js';
import { Logger } from '../shared/libs/logger/logger.js';
import { HttpError } from './http-error.js';
import type { Middleware } from './middleware.interface.js';

export const AVATAR_URL_PREFIX = '/uploads/avatars';
const PNG_SIGNATURE = Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]);
const JPEG_SIGNATURE = Buffer.from([255, 216, 255]);

@injectable()
export class AvatarStorage implements Middleware {
  public readonly publicDirectory: string;
  private readonly receiveAvatar: RequestHandler;

  constructor(
    @inject(Config) config: Config,
    @inject(Logger) private readonly logger: Logger,
  ) {
    const root = resolve(config.uploadDir);
    this.publicDirectory = join(root, 'public');
    this.receiveAvatar = multer({ dest: join(root, 'pending') }).single('avatar');
  }

  public async execute(request: Request, response: Response, next: NextFunction): Promise<void> {
    await new Promise<void>((complete, fail) => {
      this.receiveAvatar(request, response, (error?: unknown) => {
        if (!error) {
          complete();
        } else if (error instanceof Error && 'code' in error && !(error instanceof multer.MulterError)) {
          fail(error);
        } else {
          fail(new HttpError(StatusCodes.BAD_REQUEST, 'Не удалось прочитать данные формы.'));
        }
      });
    });

    const pendingPath = request.file?.path;
    if (pendingPath) {
      if (response.destroyed) {
        await this.removePending(pendingPath);
        return;
      }
      response.once('close', () => {
        void this.removePending(pendingPath);
      });
    }
    next();
  }

  public async store(file?: Express.Multer.File): Promise<string | undefined> {
    if (!file) {
      return undefined;
    }

    const extension = await this.getExtension(file);
    const filename = `${randomUUID()}.${extension}`;
    await mkdir(this.publicDirectory, { recursive: true });
    await rename(file.path, join(this.publicDirectory, filename));
    return `${AVATAR_URL_PREFIX}/${filename}`;
  }

  public async remove(avatarPath?: string): Promise<void> {
    if (!avatarPath?.startsWith(`${AVATAR_URL_PREFIX}/`)) {
      return;
    }

    const filename = avatarPath.slice(AVATAR_URL_PREFIX.length + 1);
    if (!/^[a-f0-9-]{36}\.(png|jpg)$/.test(filename)) {
      return;
    }

    try {
      await rm(join(this.publicDirectory, filename), { force: true });
    } catch (error) {
      this.logger.error('Не удалось удалить файл аватара.', { error: String(error) });
    }
  }

  private async removePending(path: string): Promise<void> {
    try {
      await rm(path, { force: true });
    } catch (error) {
      this.logger.error('Не удалось удалить временный файл аватара.', { error: String(error) });
    }
  }

  private async getExtension(file: Express.Multer.File): Promise<'png' | 'jpg'> {
    const handle = await open(file.path);
    const signature = Buffer.alloc(PNG_SIGNATURE.length);
    try {
      await handle.read(signature, 0, signature.length, 0);
    } finally {
      await handle.close();
    }

    if (file.mimetype === 'image/png' && signature.equals(PNG_SIGNATURE)) {
      return 'png';
    }

    if (file.mimetype === 'image/jpeg' && signature.subarray(0, JPEG_SIGNATURE.length).equals(JPEG_SIGNATURE)) {
      return 'jpg';
    }

    throw new HttpError(StatusCodes.UNSUPPORTED_MEDIA_TYPE, 'Аватар должен быть изображением JPEG или PNG.');
  }
}
