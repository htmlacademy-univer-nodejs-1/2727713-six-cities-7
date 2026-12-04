import { inject, injectable } from 'inversify';
import { pino } from 'pino';
import type { Logger as PinoLogger, LoggerOptions } from 'pino';

@injectable()
export class Logger {
  private readonly logger: PinoLogger;

  constructor(@inject('LoggerOptions') options: LoggerOptions) {
    this.logger = pino(options);
  }

  public info(message: string): void {
    this.logger.info(message);
  }

  public error(message: string): void {
    this.logger.error(message);
  }
}
