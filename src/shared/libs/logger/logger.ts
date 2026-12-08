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

  public warn(message: string, context: Record<string, unknown>): void {
    this.logger.warn(context, message);
  }

  public error(message: string, context: Record<string, unknown> = {}): void {
    this.logger.error(context, message);
  }
}
