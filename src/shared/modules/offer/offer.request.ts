import { Expose, Transform, Type } from 'class-transformer';
import {
  ArrayMaxSize, ArrayMinSize, ArrayUnique, IsArray, IsBoolean, IsDefined, IsEnum, IsInt, IsISO8601, IsNumber, IsObject,
  IsString, Length, Matches, Max, Min, Validate, ValidateNested, ValidatorConstraint,
} from 'class-validator';
import type { ValidatorConstraintInterface } from 'class-validator';
import { City, Good, OfferType } from '../../types/index.js';
import type { Location } from '../../types/index.js';

const URI_NAME_CHARACTER = '[a-z0-9._~!$&\'()*+,;=-]|%[a-f0-9]{2}';
const URI_AUTHORITY = `//(?:(?:${URI_NAME_CHARACTER}|:)*@)?(?:(?:${URI_NAME_CHARACTER})*|\\[[a-z0-9.:-]+\\])(?::\\d*)?`;
const URI_PATH = `(?:${URI_NAME_CHARACTER}|[:@/])*`;
const URI_QUERY_OR_FRAGMENT = `(?:${URI_NAME_CHARACTER}|[:@/?])*`;
const URI_REFERENCE = new RegExp(
  `^(?=.)(?:[a-z][a-z0-9+.-]*:|(?![^/?#]*:))(?:${URI_AUTHORITY}(?:/${URI_PATH})?|(?!//)${URI_PATH})` +
  `(?:\\?${URI_QUERY_OR_FRAGMENT})?(?:#${URI_QUERY_OR_FRAGMENT})?$`, 'i',
);
const DATE_TIME = /^\d{4}-\d{2}-\d{2}T(?:[01]\d|2[0-3]):[0-5]\d:[0-5]\d(?:\.\d+)?(?:Z|[+-](?:[01]\d|2[0-3]):[0-5]\d)$/;

@ValidatorConstraint({ name: 'ratingPrecision' })
class RatingPrecision implements ValidatorConstraintInterface {
  public validate(value: unknown): boolean {
    return typeof value === 'number' && Number.isInteger(value * 10);
  }
}

export class OfferLocation implements Location {
  @Expose()
  @IsDefined()
  @IsNumber()
  @Min(-90)
  @Max(90)
  public latitude!: number;

  @Expose()
  @IsDefined()
  @IsNumber()
  @Min(-180)
  @Max(180)
  public longitude!: number;
}

export class OfferRequestDto {
  @Expose()
  @IsString()
  @Length(10, 100)
  public title!: string;

  @Expose()
  @IsString()
  @Length(20, 1024)
  public description!: string;

  @Expose()
  @Transform(({ value }) => typeof value === 'string' ? value.toUpperCase() : value)
  @IsISO8601({ strict: true, strictSeparator: true })
  @Matches(DATE_TIME)
  public postDate!: string;

  @Expose()
  @IsEnum(City)
  public city!: City;

  @Expose()
  @Matches(URI_REFERENCE)
  public previewImage!: string;

  @Expose()
  @IsArray()
  @ArrayMinSize(6)
  @ArrayMaxSize(6)
  @Matches(URI_REFERENCE, { each: true })
  public images!: string[];

  @Expose()
  @IsBoolean()
  public isPremium!: boolean;

  @Expose()
  @IsNumber()
  @Min(1)
  @Max(5)
  @Validate(RatingPrecision)
  public rating!: number;

  @Expose()
  @IsEnum(OfferType)
  public type!: OfferType;

  @Expose()
  @IsInt()
  @Min(1)
  @Max(8)
  public bedrooms!: number;

  @Expose()
  @IsInt()
  @Min(1)
  @Max(10)
  public maxAdults!: number;

  @Expose()
  @IsNumber()
  @Min(100)
  @Max(100000)
  public price!: number;

  @Expose()
  @IsArray()
  @ArrayMinSize(1)
  @ArrayUnique()
  @IsEnum(Good, { each: true })
  public goods!: Good[];

  @Expose()
  @Type(() => OfferLocation)
  @IsObject()
  @ValidateNested()
  public location!: OfferLocation;
}
