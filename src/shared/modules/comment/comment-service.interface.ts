import type { CreateCommentDto } from './comment.dto.js';
import type { CommentWithAuthor } from './comment.model.js';

export interface CommentServiceInterface {
  create(dto: CreateCommentDto): Promise<CommentWithAuthor | null>;
  findByOfferId(offerId: string): Promise<CommentWithAuthor[] | null>;
}
