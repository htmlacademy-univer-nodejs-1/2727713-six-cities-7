import type { NextFunction, Request, Response } from 'express';
import { StatusCodes } from 'http-status-codes';
import type { Authentication, AuthSession } from './authentication.js';
import { HttpError, unauthorized } from './http-error.js';
import type { Middleware } from './middleware.interface.js';

export type SessionResponse = Response<unknown, { session?: AuthSession }>;

export function requireSession(response: SessionResponse): AuthSession {
  const { session } = response.locals;
  if (!session) {
    throw unauthorized();
  }
  return session;
}

export class AuthenticateMiddleware implements Middleware {
  constructor(
    private readonly auth: Authentication,
    private readonly access: 'required' | 'optional' | 'anonymous' = 'required',
  ) {}

  public async execute(request: Request, response: SessionResponse, next: NextFunction): Promise<void> {
    if (this.access === 'optional') {
      response.vary('Authorization');
    }

    const authorization = request.get('authorization');
    const session = await this.auth.identify(authorization);

    if (this.access === 'anonymous') {
      if (session) {
        throw new HttpError(StatusCodes.FORBIDDEN, 'Регистрация доступна только анонимным клиентам.');
      }
    } else if (session) {
      response.locals.session = session;
    } else if (this.access === 'required' || authorization !== undefined) {
      throw unauthorized();
    }

    next();
  }
}
