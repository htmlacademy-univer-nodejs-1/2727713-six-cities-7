import { inject, injectable } from 'inversify';
import type { ErrorRequestHandler } from 'express';
import { StatusCodes } from 'http-status-codes';
import mongoose from 'mongoose';
import { Logger } from '../shared/libs/logger/logger.js';
import { HttpError } from './http-error.js';

@injectable()
export class ExceptionFilter {
  constructor(@inject(Logger) private readonly logger: Logger) {}

  public readonly catch: ErrorRequestHandler = (error: unknown, request, response, next) => {
    const httpError = this.getHttpError(error);
    const context = {
      method: request.method,
      path: request.path,
      status: httpError.status,
    };

    if (httpError.status < StatusCodes.INTERNAL_SERVER_ERROR) {
      this.logger.warn(httpError.message, context);
    } else {
      this.logger.error(httpError.message, {
        ...context,
        error: error instanceof Error ? error.stack : String(error),
      });
    }

    if (response.headersSent) {
      next(error);
      return;
    }

    if (httpError.status === StatusCodes.UNAUTHORIZED) {
      response.set('WWW-Authenticate', 'Bearer');
    }

    response.status(httpError.status).json({ message: httpError.message });
  };

  private getHttpError(error: unknown): HttpError {
    if (error instanceof HttpError) {
      return error;
    }

    if (error instanceof mongoose.Error.CastError || error instanceof mongoose.Error.ValidationError) {
      return new HttpError(StatusCodes.BAD_REQUEST, 'Проверьте параметры запроса.');
    }

    if (error instanceof Error && 'status' in error && typeof error.status === 'number'
      && error.status >= 400 && error.status < 500) {
      return new HttpError(error.status, 'Не удалось обработать запрос.');
    }

    return new HttpError(StatusCodes.INTERNAL_SERVER_ERROR, 'Внутренняя ошибка сервера.');
  }
}
