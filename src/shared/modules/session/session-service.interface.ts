import type { CreateSessionDto } from './session.dto.js';
import type { SessionDocument } from './session.model.js';

export interface SessionServiceInterface {
  create(dto: CreateSessionDto): Promise<SessionDocument>;
  findActiveById(id: string, userId: string): Promise<SessionDocument | null>;
  deleteById(id: string, userId: string): Promise<boolean>;
}
