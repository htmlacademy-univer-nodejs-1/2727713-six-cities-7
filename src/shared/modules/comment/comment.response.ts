import { Expose, Transform, Type } from 'class-transformer';
import { PublicUserResponse } from '../user/user.response.js';

export class CommentResponse {
  @Expose()
  @Transform(({ obj }) => String(obj._id), { toClassOnly: true })
  public id!: string;

  @Expose()
  public text!: string;

  @Expose()
  public postDate!: Date;

  @Expose()
  public rating!: number;

  @Expose()
  @Type(() => PublicUserResponse)
  public author!: PublicUserResponse;
}
