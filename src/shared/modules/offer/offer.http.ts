import { StatusCodes } from 'http-status-codes';
import { HttpError } from '../../../rest/http-error.js';

export function offerNotFound(): HttpError {
  return new HttpError(StatusCodes.NOT_FOUND, 'Предложение не найдено.');
}

export function requireOfferResult<T>(result: T | null | false): T {
  if (result === null || result === false) {
    throw offerNotFound();
  }
  return result;
}
