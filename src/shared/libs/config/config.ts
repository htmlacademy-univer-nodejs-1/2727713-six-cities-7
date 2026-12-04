import convict from 'convict';
import formats from 'convict-format-with-validator';
import dotenv from 'dotenv';
import { injectable } from 'inversify';

convict.addFormats(formats);

type Environment = { PORT: string; DB_HOST: string; SALT: string };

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
  public readonly salt: string;

  constructor() {
    dotenv.config();
    const config = convict(schema);
    config.validate({ allowed: 'strict' });
    this.port = Number(config.get('PORT'));
    this.dbHost = config.get('DB_HOST');
    this.salt = config.get('SALT');
  }
}
