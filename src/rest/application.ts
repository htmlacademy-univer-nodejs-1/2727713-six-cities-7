import { once } from 'node:events';
import { createServer } from 'node:http';
import type { Server } from 'node:http';
import { resolve } from 'node:path';
import cors from 'cors';
import express from 'express';
import { StatusCodes } from 'http-status-codes';
import { inject, injectable, multiInject } from 'inversify';
import { Config } from '../shared/libs/config/config.js';
import { MongoDatabase } from '../shared/libs/database/mongo-database.js';
import { Logger } from '../shared/libs/logger/logger.js';
import { STATIC_IMAGE_URL_PREFIX } from '../shared/static-images.js';
import { AVATAR_URL_PREFIX, AvatarStorage } from './avatar-storage.js';
import { HttpControllerToken } from './controller.js';
import type { HttpController } from './controller.js';
import { ExceptionFilter } from './exception-filter.js';
import { HttpError } from './http-error.js';

@injectable()
export class Application {
  private readonly app = express();

  constructor(
    @inject(Logger) private readonly logger: Logger,
    @inject(Config) private readonly config: Config,
    @inject(MongoDatabase) private readonly database: MongoDatabase,
    @inject(AvatarStorage) private readonly avatars: AvatarStorage,
    @inject(ExceptionFilter) private readonly exceptionFilter: ExceptionFilter,
    @multiInject(HttpControllerToken) private readonly controllers: HttpController[],
  ) {}

  public async init(): Promise<Server> {
    this.registerMiddleware();
    for (const { path, router } of this.controllers) {
      this.app.use(path, router);
    }

    this.app.use((_request, _response, next) => {
      next(new HttpError(StatusCodes.NOT_FOUND, 'Маршрут не найден.'));
    });
    this.app.use(this.exceptionFilter.catch);

    await this.database.connect(this.config.dbUri);
    const server = createServer(this.app);
    try {
      const listening = once(server, 'listening');
      server.listen(this.config.port);
      await listening;
    } catch (error) {
      await this.database.disconnect();
      throw error;
    }

    this.logger.info(`HTTP-сервер запущен на порту ${this.config.port}`);
    return server;
  }

  private registerMiddleware(): void {
    this.app.disable('x-powered-by');
    this.app.use(cors({ exposedHeaders: ['Location', 'WWW-Authenticate'] }));
    this.app.use(express.json());
    this.app.use(AVATAR_URL_PREFIX, express.static(this.avatars.publicDirectory, { index: false, redirect: false }));
    this.app.use(STATIC_IMAGE_URL_PREFIX, express.static(resolve('markup', 'img'), { index: false, redirect: false }));
  }
}
