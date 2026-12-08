import { model, Schema } from 'mongoose';
import type { HydratedDocument, Types } from 'mongoose';

export type SessionEntity = {
  user: Types.ObjectId;
  expiresAt: Date;
};

export type SessionDocument = HydratedDocument<SessionEntity>;
export const SessionModelToken = Symbol('SessionModel');

const sessionSchema = new Schema<SessionEntity>({
  user: { type: Schema.Types.ObjectId, ref: 'User', required: true },
  expiresAt: { type: Date, required: true, expires: 0 },
}, { collection: 'sessions' });

export const SessionModel = model('Session', sessionSchema);
