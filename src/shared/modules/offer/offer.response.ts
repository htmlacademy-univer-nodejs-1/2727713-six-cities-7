import { Expose, Transform, Type } from 'class-transformer';
import { toStaticImageUrl } from '../../static-images.js';
import type { City, Good, OfferType } from '../../types/index.js';
import { PublicUserResponse } from '../user/user.response.js';
import { OfferLocation } from './offer.request.js';

export class OfferSummaryResponse {
  @Expose()
  @Transform(({ obj }) => String(obj._id), { toClassOnly: true })
  public id!: string;

  @Expose()
  public title!: string;

  @Expose()
  public postDate!: Date;

  @Expose()
  public city!: City;

  @Expose()
  @Transform(({ value }) => toStaticImageUrl(value), { toClassOnly: true })
  public previewImage!: string;

  @Expose()
  public isPremium!: boolean;

  @Expose()
  public isFavorite!: boolean;

  @Expose()
  public rating!: number;

  @Expose()
  public type!: OfferType;

  @Expose()
  public price!: number;

  @Expose()
  public commentsCount!: number;

  @Expose()
  @Type(() => OfferLocation)
  public location!: OfferLocation;
}

export class OfferDetailsResponse extends OfferSummaryResponse {
  @Expose()
  public description!: string;

  @Expose()
  @Transform(({ value }: { value: string[] }) => value.map(toStaticImageUrl), { toClassOnly: true })
  public images!: string[];

  @Expose()
  public bedrooms!: number;

  @Expose()
  public maxAdults!: number;

  @Expose()
  public goods!: Good[];

  @Expose()
  @Type(() => PublicUserResponse)
  public author!: PublicUserResponse;

}
