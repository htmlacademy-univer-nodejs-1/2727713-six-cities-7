import { StatusCodes } from 'http-status-codes';
import { HttpError } from '../../../rest/http-error.js';
import type { OfferMutationResult } from './offer-service.interface.js';

export function offerNotFound(): HttpError {
  return new HttpError(StatusCodes.NOT_FOUND, 'Предложение не найдено.');
}

export function requireOfferResult<T>(result: T | null | false): T {
  if (result === null || result === false) {
    throw offerNotFound();
  }
  return result;
}

export function requireOfferMutationResult<T>(result: OfferMutationResult<T>): T {
  if (result === 'forbidden') {
    throw new HttpError(StatusCodes.FORBIDDEN, 'Действие разрешено только автору предложения.');
  }
  return requireOfferResult(result);
}
