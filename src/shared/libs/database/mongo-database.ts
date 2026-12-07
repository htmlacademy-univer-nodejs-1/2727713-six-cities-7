import { inject, injectable } from 'inversify';
import mongoose from 'mongoose';
import { Logger } from '../logger/logger.js';

@injectable()
export class MongoDatabase {
  constructor(@inject(Logger) private readonly logger: Logger) {}

  public async connect(uri: string): Promise<void> {
    this.logger.info('Подключение к MongoDB…');
    await mongoose.connect(uri, { serverSelectionTimeoutMS: 5000 });
    this.logger.info('Соединение с MongoDB установлено.');
  }

  public async disconnect(): Promise<void> {
    await mongoose.disconnect();
  }
}
