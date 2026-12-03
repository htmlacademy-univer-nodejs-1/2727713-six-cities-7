import { createReadStream } from 'node:fs';
import { createInterface } from 'node:readline';
import { FileReader } from './file-reader.interface.js';
import { City, Good, Offer, OfferType, UserType } from '../../types/index.js';

export class TSVFileReader implements FileReader {
  constructor(
    private readonly filename: string
  ) {}

  private parseLineToOffer(line: string): Offer {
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
    ] = line.split('\t');

    const [latitude, longitude] = coordinates.split(';');

    return {
      title,
      description,
      postDate: new Date(createdDate),
      city: city as City,
      previewImage,
      images: images.split(';'),
      isPremium: isPremium === 'true',
      isFavorite: isFavorite === 'true',
      rating: Number.parseFloat(rating),
      type: type as OfferType,
      bedrooms: Number.parseInt(bedrooms, 10),
      maxAdults: Number.parseInt(maxAdults, 10),
      price: Number.parseInt(price, 10),
      goods: goods.split(';') as Good[],
      author: {
        name: authorName,
        email: authorEmail,
        avatarPath: authorAvatar,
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

    try {
      for await (const line of lines) {
        if (line.trim()) {
          yield this.parseLineToOffer(line);
        }
      }
    } finally {
      lines.close();
      input.destroy();
    }
  }
}
