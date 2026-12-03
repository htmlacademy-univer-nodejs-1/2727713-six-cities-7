import { once } from 'node:events';
import { Command } from './command.interface.js';
import { TSVFileReader } from '../../shared/libs/file-reader/index.js';

export class ImportCommand implements Command {
  public getName(): string {
    return '--import';
  }

  public async execute(filename: string): Promise<void> {
    if (!filename) {
      throw new Error('Укажите путь к TSV-файлу. Пример: --import ./mocks/mock-data.tsv');
    }

    for await (const offer of new TSVFileReader(filename).read()) {
      if (!process.stdout.write(`${JSON.stringify(offer)}\n`)) {
        await once(process.stdout, 'drain');
      }
    }
  }
}
