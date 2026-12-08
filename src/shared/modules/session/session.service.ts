import { inject, injectable } from 'inversify';
import type { Model } from 'mongoose';
import type { SessionServiceInterface } from './session-service.interface.js';
import type { CreateSessionDto } from './session.dto.js';
import { SessionModelToken } from './session.model.js';
import type { SessionDocument, SessionEntity } from './session.model.js';

@injectable()
export class SessionService implements SessionServiceInterface {
  constructor(@inject(SessionModelToken) private readonly sessions: Model<SessionEntity>) {}

  public create(dto: CreateSessionDto): Promise<SessionDocument> {
    return this.sessions.create(dto);
  }

  public findActiveById(id: string, userId: string): Promise<SessionDocument | null> {
    return this.sessions.findOne({ _id: id, user: userId, expiresAt: { $gt: new Date() } }).exec();
  }

  public async deleteById(id: string, userId: string): Promise<boolean> {
    const result = await this.sessions.deleteOne({ _id: id, user: userId }).exec();
    return result.deletedCount > 0;
  }
}
