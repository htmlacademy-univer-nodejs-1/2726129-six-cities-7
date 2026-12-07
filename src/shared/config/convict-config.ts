import convict from 'convict';
import { injectable } from 'inversify';
import { CONFIG_SCHEMA } from './config-schema.js';
import type { Config } from './config.js';
import { loadEnvironment } from './load-environment.js';

@injectable()
export class ConvictConfig implements Config {
  public readonly port: number;
  public readonly databaseHost: string;
  public readonly databaseUri: string;
  public readonly salt: string;
  public readonly jwtSecret: string;
  public readonly uploadDirectory: string;

  constructor() {
    loadEnvironment();
    const config = convict(CONFIG_SCHEMA).validate({ allowed: 'strict' });

    this.port = config.get('port');
    this.databaseHost = config.get('databaseHost');
    this.databaseUri = config.get('databaseUri');
    this.salt = config.get('salt');
    this.jwtSecret = config.get('jwtSecret');
    this.uploadDirectory = config.get('uploadDirectory');
  }
}
