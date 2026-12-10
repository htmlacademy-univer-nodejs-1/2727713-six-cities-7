import { Router } from 'express';
import type { RequestHandler, Response } from 'express';
import asyncHandler from 'express-async-handler';
import { StatusCodes } from 'http-status-codes';
import { injectable, unmanaged } from 'inversify';
import type { Middleware } from './middleware.interface.js';

export interface Route {
  path: string;
  method: 'get' | 'post' | 'patch' | 'put' | 'delete';
  handler: RequestHandler;
  middleware?: readonly Middleware[];
}

export interface HttpController {
  readonly path: string;
  readonly router: Router;
}

export const HttpControllerToken = Symbol('HttpController');

@injectable()
export abstract class Controller implements HttpController {
  public readonly router = Router();

  constructor(@unmanaged() public readonly path: string) {}

  protected addRoute({ path, method, handler, middleware = [] }: Route): void {
    const handlers = middleware.map((item) => asyncHandler(item.execute.bind(item)));
    this.router[method](path, ...handlers, asyncHandler(handler.bind(this)));
  }

  protected ok(response: Response, body: unknown): void {
    response.status(StatusCodes.OK).json(body);
  }

  protected created(response: Response, body: unknown, location?: string): void {
    if (location) {
      response.location(location);
    }
    response.status(StatusCodes.CREATED).json(body);
  }

  protected noContent(response: Response): void {
    response.status(StatusCodes.NO_CONTENT).end();
  }
}
