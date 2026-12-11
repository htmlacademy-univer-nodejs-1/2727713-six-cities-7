import type { NextFunction, Request, RequestHandler, Response } from 'express';
import { StatusCodes } from 'http-status-codes';
import { inject, injectable } from 'inversify';
import { extension } from 'mime-types';
import multer from 'multer';
import { nanoid } from 'nanoid';
import { AvatarStorage } from './avatar-storage.js';
import { HttpError } from './http-error.js';
import type { Middleware } from './middleware.interface.js';

@injectable()
export class UploadAvatarMiddleware implements Middleware {
  private readonly receiveAvatar: RequestHandler;

  constructor(@inject(AvatarStorage) private readonly avatars: AvatarStorage) {
    const storage = multer.diskStorage({
      destination: this.avatars.pendingDirectory,
      filename(_request, file, done) {
        const fileExtension = extension(file.mimetype);
        const filename = nanoid();
        done(null, fileExtension ? `${filename}.${fileExtension}` : filename);
      },
    });
    this.receiveAvatar = multer({ storage }).single('avatar');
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
        await this.avatars.removePending(pendingPath);
        return;
      }
      response.once('close', () => {
        void this.avatars.removePending(pendingPath);
      });
    }
    next();
  }
}
