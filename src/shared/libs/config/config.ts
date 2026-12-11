import convict from 'convict';
import formats from 'convict-format-with-validator';
import dotenv from 'dotenv';
import { injectable } from 'inversify';

convict.addFormats(formats);

type Environment = { PORT: string; DB_HOST: string; DB_URI: string; SALT: string; UPLOAD_DIR: string; AVATAR_UPLOAD_DIR: string };

const schema: convict.Schema<Environment> = {
  PORT: {
    env: 'PORT',
    default: '',
    format(value: string) {
      if (!/^\d+$/.test(value) || Number(value) < 1 || Number(value) > 65535) {
        throw new Error('PORT must be an integer between 1 and 65535');
      }
    },
  },
  DB_HOST: { env: 'DB_HOST', default: '', format: 'ipaddress' },
  DB_URI: { env: 'DB_URI', default: '', sensitive: true },
  UPLOAD_DIR: { env: 'UPLOAD_DIR', default: 'build/avatars' },
  AVATAR_UPLOAD_DIR: { env: 'AVATAR_UPLOAD_DIR', default: '' },
  SALT: {
    env: 'SALT',
    default: '',
    sensitive: true,
    format(value: string) {
      if (!value.trim()) {
        throw new Error('SALT is required');
      }
    },
  },
};

@injectable()
export class Config {
  public readonly port: number;
  public readonly dbHost: string;
  public readonly dbUri: string;
  public readonly salt: string;
  public readonly uploadDir: string;

  constructor() {
    dotenv.config();
    const config = convict(schema);
    config.validate({ allowed: 'strict' });
    this.port = Number(config.get('PORT'));
    this.dbHost = config.get('DB_HOST');
    const host = this.dbHost.includes(':') ? `[${this.dbHost}]` : this.dbHost;
    this.dbUri = config.get('DB_URI') || `mongodb://admin:test@${host}:27017/six-cities?authSource=admin`;
    this.salt = config.get('SALT');
    this.uploadDir = config.get('AVATAR_UPLOAD_DIR') || config.get('UPLOAD_DIR');
  }
}
