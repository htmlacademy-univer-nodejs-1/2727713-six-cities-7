import { plainToInstance } from 'class-transformer';
import type { ClassConstructor } from 'class-transformer';
import { validateSync } from 'class-validator';
import type { NextFunction, Request, Response } from 'express';
import { StatusCodes } from 'http-status-codes';
import { HttpError } from './http-error.js';
import type { Middleware } from './middleware.interface.js';

function includesInputFields(input: unknown, dto: unknown): boolean {
  if (typeof input !== 'object' || input === null) {
    return true;
  }

  return typeof dto === 'object' && dto !== null && Object.entries(input).every(([key, value]) =>
    Object.prototype.hasOwnProperty.call(dto, key) && includesInputFields(value, (dto as Record<string, unknown>)[key]));
}

type BodyValidationOptions = { partial?: boolean; allowEmpty?: boolean };

export class ValidateBodyMiddleware implements Middleware {
  constructor(
    private readonly dto: ClassConstructor<object>,
    private readonly options: BodyValidationOptions = {},
  ) {}

  public execute(request: Request, _response: Response, next: NextFunction): void {
    const body: unknown = request.body;
    if (!body || typeof body !== 'object' || Array.isArray(body)) {
      throw new HttpError(StatusCodes.BAD_REQUEST, 'Тело запроса должно быть объектом.');
    }

    if (!this.options.allowEmpty && Object.keys(body).length === 0) {
      throw new HttpError(StatusCodes.BAD_REQUEST, 'Передайте данные в теле запроса.');
    }

    const dto = plainToInstance(this.dto, body, { excludeExtraneousValues: true, exposeUnsetFields: false });
    if (!includesInputFields(body, dto) || validateSync(dto, {
      forbidUnknownValues: !this.options.allowEmpty,
      skipUndefinedProperties: this.options.partial,
    }).length) {
      throw new HttpError(StatusCodes.BAD_REQUEST, 'Проверьте поля и значения в теле запроса.');
    }

    request.body = dto;
    next();
  }
}
