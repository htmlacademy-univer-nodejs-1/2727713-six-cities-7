import { StatusCodes } from 'http-status-codes';
import { HttpError } from '../../../rest/http-error.js';

export function parseOfferId(value: string): string {
  if (!/^[a-f0-9]{24}$/i.test(value)) {
    throw new HttpError(StatusCodes.BAD_REQUEST, 'Некорректный идентификатор предложения.');
  }
  return value;
}

export function offerNotFound(): HttpError {
  return new HttpError(StatusCodes.NOT_FOUND, 'Предложение не найдено.');
}
