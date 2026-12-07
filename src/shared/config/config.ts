export interface Config {
  readonly port: number;
  readonly databaseHost: string;
  readonly databaseUri: string;
  readonly salt: string;
  readonly uploadDirectory: string;
}
