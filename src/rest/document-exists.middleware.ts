import type { NextFunction, Request, Response } from 'express';
import type { DocumentExists } from '../shared/libs/database/document-exists.interface.js';
import type { HttpError } from './http-error.js';
import type { Middleware } from './middleware.interface.js';

export class DocumentExistsMiddleware implements Middleware {
  constructor(
    private readonly service: DocumentExists,
    private readonly parameter: string,
    private readonly notFound: () => HttpError,
  ) {}

  public async execute(request: Request, _response: Response, next: NextFunction): Promise<void> {
    if (!await this.service.exists(request.params[this.parameter])) {
      throw this.notFound();
    }
    next();
  }
}
