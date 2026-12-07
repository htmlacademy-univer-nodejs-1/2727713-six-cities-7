import { inject, injectable } from 'inversify';
import { Command } from './command.interface.js';
import { MongoDatabase } from '../../shared/libs/database/mongo-database.js';
import { TSVFileReader } from '../../shared/libs/file-reader/index.js';
import type { OfferServiceInterface } from '../../shared/modules/offer/offer-service.interface.js';
import { OfferService } from '../../shared/modules/offer/offer.service.js';
import type { UserServiceInterface } from '../../shared/modules/user/user-service.interface.js';
import { UserService } from '../../shared/modules/user/user.service.js';

@injectable()
export class ImportCommand implements Command {
  constructor(
    @inject(MongoDatabase) private readonly database: MongoDatabase,
    @inject(OfferService) private readonly offerService: OfferServiceInterface,
    @inject(UserService) private readonly userService: UserServiceInterface,
  ) {}

  public getName(): string {
    return '--import';
  }

  public async execute(filename: string, uri: string): Promise<void> {
    if (!filename || !uri) {
      throw new Error('Использование: --import <путь к TSV-файлу> <MongoDB URI>');
    }

    let imported = 0;
    try {
      await this.database.connect(uri);

      for await (const { author, ...offer } of new TSVFileReader(filename).read()) {
        const user = await this.userService.findOrCreate(author);
        await this.offerService.create({ ...offer, author: user._id });
        imported++;
      }
    } catch (error) {
      const message = error instanceof Error ? error.message : String(error);
      throw new Error(`Импорт остановлен. Сохранено объявлений: ${imported}. ${message}`);
    } finally {
      await this.database.disconnect();
    }

    console.info(`Импортировано объявлений: ${imported}`);
  }
}
