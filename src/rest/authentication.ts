import { inject, injectable } from 'inversify';
import jwt from 'jsonwebtoken';
import type { JwtPayload } from 'jsonwebtoken';
import { Config } from '../shared/libs/config/config.js';
import type { SessionServiceInterface } from '../shared/modules/session/session-service.interface.js';
import { SessionService } from '../shared/modules/session/session.service.js';
import { unauthorized } from './http-error.js';

const SESSION_LIFETIME_SECONDS = 24 * 60 * 60;
const OBJECT_ID_PATTERN = /^[a-f0-9]{24}$/;

type AuthSession = {
  userId: string;
  sessionId: string;
};

@injectable()
export class Authentication {
  constructor(
    @inject(Config) private readonly config: Config,
    @inject(SessionService) private readonly sessions: SessionServiceInterface,
  ) {}

  public async issueToken(userId: string): Promise<string> {
    const expiresAt = Math.floor(Date.now() / 1000) + SESSION_LIFETIME_SECONDS;
    const session = await this.sessions.create({ user: userId, expiresAt: new Date(expiresAt * 1000) });
    return jwt.sign({ exp: expiresAt }, this.config.salt, {
      algorithm: 'HS256',
      subject: userId,
      jwtid: session._id.toString(),
    });
  }

  public async identify(authorization?: string): Promise<AuthSession | null> {
    const token = authorization?.match(/^Bearer +(\S+)$/i)?.[1];
    if (!token) {
      return null;
    }

    let payload: string | JwtPayload;
    try {
      payload = jwt.verify(token, this.config.salt, { algorithms: ['HS256'] });
    } catch (error) {
      if (error instanceof jwt.JsonWebTokenError) {
        return null;
      }
      throw error;
    }

    if (typeof payload === 'string' || typeof payload.sub !== 'string' || typeof payload.jti !== 'string'
      || !OBJECT_ID_PATTERN.test(payload.sub) || !OBJECT_ID_PATTERN.test(payload.jti)) {
      return null;
    }

    const session = await this.sessions.findActiveById(payload.jti, payload.sub);
    return session ? { userId: payload.sub, sessionId: payload.jti } : null;
  }

  public async require(authorization?: string): Promise<AuthSession> {
    const session = await this.identify(authorization);
    if (!session) {
      throw unauthorized();
    }
    return session;
  }

  public async optionalUserId(authorization?: string): Promise<string | undefined> {
    return authorization === undefined ? undefined : (await this.require(authorization)).userId;
  }

  public async revoke({ userId, sessionId }: AuthSession): Promise<void> {
    await this.sessions.deleteById(sessionId, userId);
  }
}
