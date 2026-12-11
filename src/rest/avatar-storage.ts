import { mkdir, open, rename, rm } from 'node:fs/promises';
import { join, resolve } from 'node:path';
import { StatusCodes } from 'http-status-codes';
import { inject, injectable } from 'inversify';
import { Config } from '../shared/libs/config/config.js';
import { Logger } from '../shared/libs/logger/logger.js';
import { HttpError } from './http-error.js';

export const AVATAR_URL_PREFIX = '/uploads/avatars';
const PNG_SIGNATURE = Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]);
const JPEG_SIGNATURE = Buffer.from([255, 216, 255]);
const STORED_AVATAR_FILENAME = /^(?:[A-Za-z0-9_-]{21}|[a-f0-9-]{36})\.(?:png|jpe?g)$/;

@injectable()
export class AvatarStorage {
  public readonly publicDirectory: string;
  public readonly pendingDirectory: string;

  constructor(
    @inject(Config) config: Config,
    @inject(Logger) private readonly logger: Logger,
  ) {
    const root = resolve(config.uploadDir);
    this.publicDirectory = join(root, 'public');
    this.pendingDirectory = join(root, 'pending');
  }

  public async store(file?: Express.Multer.File): Promise<string | undefined> {
    if (!file) {
      return undefined;
    }

    await this.validateImage(file);
    await mkdir(this.publicDirectory, { recursive: true });
    await rename(file.path, join(this.publicDirectory, file.filename));
    return `${AVATAR_URL_PREFIX}/${file.filename}`;
  }

  public async remove(avatarPath?: string): Promise<void> {
    if (!avatarPath?.startsWith(`${AVATAR_URL_PREFIX}/`)) {
      return;
    }

    const filename = avatarPath.slice(AVATAR_URL_PREFIX.length + 1);
    if (!STORED_AVATAR_FILENAME.test(filename)) {
      return;
    }

    try {
      await rm(join(this.publicDirectory, filename), { force: true });
    } catch (error) {
      this.logger.error('Не удалось удалить файл аватара.', { error: String(error) });
    }
  }

  public async removePending(path: string): Promise<void> {
    try {
      await rm(path, { force: true });
    } catch (error) {
      this.logger.error('Не удалось удалить временный файл аватара.', { error: String(error) });
    }
  }

  private async validateImage(file: Express.Multer.File): Promise<void> {
    const handle = await open(file.path);
    const signature = Buffer.alloc(PNG_SIGNATURE.length);
    try {
      await handle.read(signature, 0, signature.length, 0);
    } finally {
      await handle.close();
    }

    const isPng = file.mimetype === 'image/png' && signature.equals(PNG_SIGNATURE);
    const isJpeg = file.mimetype === 'image/jpeg' && signature.subarray(0, JPEG_SIGNATURE.length).equals(JPEG_SIGNATURE);
    if (!isPng && !isJpeg) {
      throw new HttpError(StatusCodes.UNSUPPORTED_MEDIA_TYPE, 'Аватар должен быть изображением JPEG или PNG.');
    }
  }
}
