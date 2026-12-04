import { inject, injectable } from 'inversify';
import { Config } from '../shared/libs/config/config.js';
import { Logger } from '../shared/libs/logger/logger.js';

@injectable()
export class Application {
  constructor(
    @inject(Logger) private readonly logger: Logger,
    @inject(Config) private readonly config: Config,
  ) {}

  public init(): void {
    this.logger.info(`Приложение инициализировано. Порт: ${this.config.port}`);
  }
}
