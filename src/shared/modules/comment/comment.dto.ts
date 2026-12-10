import { Expose } from 'class-transformer';
import { IsInt, IsString, Length, Max, Min } from 'class-validator';

export class CreateCommentRequestDto {
  @Expose()
  @IsString()
  @Length(5, 1024)
  public text!: string;

  @Expose()
  @IsInt()
  @Min(1)
  @Max(5)
  public rating!: number;
}

export type CreateCommentDto = CreateCommentRequestDto & {
  offer: string;
  author: string;
};
