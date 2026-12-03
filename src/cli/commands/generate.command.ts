import { createWriteStream } from 'node:fs';
import { pipeline } from 'node:stream/promises';
import got from 'got';
import { Command } from './command.interface.js';
import { generateOfferRow, OfferTemplate } from '../../shared/offer-generator.js';

export class GenerateCommand implements Command {
  public getName(): string {
    return '--generate';
  }

  public async execute(count: string, filename: string, url: string): Promise<void> {
    const total = Number(count);
    if (!/^\d+$/.test(count) || !Number.isSafeInteger(total) || !filename || !url) {
      throw new Error('Использование: --generate <количество> <путь к TSV> <URL>');
    }

    const templates = await got(url, {
      timeout: { request: 5000 },
      retry: { limit: 0 },
    }).json<OfferTemplate[]>().catch((error: Error) => {
      throw new Error(`Не удалось получить заготовки по адресу ${url}. ${error.message}`);
    });
    if (!Array.isArray(templates) || !templates.length) {
      throw new Error('Сервис должен вернуть непустой массив заготовок предложений.');
    }

    function* rows() {
      for (let index = 0; index < total; index++) {
        yield `${generateOfferRow(templates)}\n`;
      }
    }

    await pipeline(rows(), createWriteStream(filename));
    console.info(`Создано предложений: ${total}`);
  }
}
