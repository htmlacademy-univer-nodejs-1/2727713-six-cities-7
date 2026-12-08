import { StatusCodes } from 'http-status-codes';

export class HttpError extends Error {
  constructor(public readonly status: number, message: string) {
    super(message);
    this.name = 'HttpError';
  }
}

export function unauthorized(message = 'Требуется действительный токен доступа.'): HttpError {
  return new HttpError(StatusCodes.UNAUTHORIZED, message);
}
