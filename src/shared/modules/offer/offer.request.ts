import { Expose, Type } from 'class-transformer';
import type { City, Good, Location, OfferType } from '../../types/index.js';
import type { CreateOfferDto } from './offer.dto.js';

export class OfferLocation implements Location {
  @Expose()
  public latitude!: number;

  @Expose()
  public longitude!: number;
}

export class OfferRequestDto implements Omit<CreateOfferDto, 'author'> {
  @Expose()
  public title!: string;

  @Expose()
  public description!: string;

  @Expose()
  @Type(() => Date)
  public postDate!: Date;

  @Expose()
  public city!: City;

  @Expose()
  public previewImage!: string;

  @Expose()
  public images!: string[];

  @Expose()
  public isPremium!: boolean;

  @Expose()
  public rating!: number;

  @Expose()
  public type!: OfferType;

  @Expose()
  public bedrooms!: number;

  @Expose()
  public maxAdults!: number;

  @Expose()
  public price!: number;

  @Expose()
  public goods!: Good[];

  @Expose()
  @Type(() => OfferLocation)
  public location!: OfferLocation;
}

type OfferJson = Omit<OfferRequestDto, 'postDate'> & { postDate: string };

export type CreateOfferRequestBody = OfferJson;
export type UpdateOfferRequestBody = Partial<OfferJson>;
