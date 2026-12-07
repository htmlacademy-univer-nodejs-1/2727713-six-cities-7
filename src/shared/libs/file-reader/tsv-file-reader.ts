import { createReadStream } from 'node:fs';
import { createInterface } from 'node:readline';
import { FileReader } from './file-reader.interface.js';
import { City, Good, Offer, OfferType, UserType } from '../../types/index.js';

const OFFER_COLUMN_COUNT = 19;

export class TSVFileReader implements FileReader {
  constructor(
    private readonly filename: string
  ) {}

  private parseLineToOffer(line: string, lineNumber: number): Offer {
    const columns = line.split('\t');
    if (columns.length !== OFFER_COLUMN_COUNT) {
      throw new Error(`Строка ${lineNumber}: ожидается ${OFFER_COLUMN_COUNT} столбцов TSV, получено ${columns.length}.`);
    }

    const [
      title,
      description,
      createdDate,
      city,
      previewImage,
      images,
      isPremium,
      isFavorite,
      rating,
      type,
      bedrooms,
      maxAdults,
      price,
      goods,
      authorName,
      authorEmail,
      authorAvatar,
      authorType,
      coordinates,
    ] = columns;

    const [latitude, longitude] = coordinates.split(';');

    return {
      title,
      description,
      postDate: new Date(createdDate),
      city: city as City,
      previewImage,
      images: images ? images.split(';') : [],
      isPremium: isPremium === 'true',
      isFavorite: isFavorite === 'true',
      rating: Number.parseFloat(rating),
      type: type as OfferType,
      bedrooms: Number.parseInt(bedrooms, 10),
      maxAdults: Number.parseInt(maxAdults, 10),
      price: Number.parseInt(price, 10),
      goods: goods ? goods.split(';') as Good[] : [],
      author: {
        name: authorName,
        email: authorEmail,
        avatarPath: authorAvatar || undefined,
        type: authorType as UserType,
      },
      location: {
        latitude: Number.parseFloat(latitude),
        longitude: Number.parseFloat(longitude),
      },
    };
  }

  public async *read(): AsyncGenerator<Offer> {
    const input = createReadStream(this.filename, { encoding: 'utf8' });
    const lines = createInterface({ input, crlfDelay: Infinity });
    let lineNumber = 0;

    try {
      for await (const line of lines) {
        lineNumber++;
        if (line.trim()) {
          yield this.parseLineToOffer(line, lineNumber);
        }
      }
    } finally {
      lines.close();
      input.destroy();
    }
  }
}
