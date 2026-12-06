import { inject, injectable } from 'inversify';
import type { Connection } from 'mongoose';
import { COMPONENT } from '../components.js';
import type { Logger } from '../logger/logger.js';
import type { DatabaseClient } from './database-client.js';

const SERVER_SELECTION_TIMEOUT_MS = 5_000;

@injectable()
export class MongoDatabaseClient implements DatabaseClient {
  constructor(
    @inject(COMPONENT.MongoConnection) private readonly connection: Connection,
    @inject(COMPONENT.Logger) private readonly logger: Logger,
  ) {}

  public async connect(uri: string): Promise<void> {
    this.logger.info('Подключение к MongoDB');

    try {
      await this.connection.openUri(uri, { serverSelectionTimeoutMS: SERVER_SELECTION_TIMEOUT_MS });
    } catch (error) {
      throw new Error('Не удалось подключиться к MongoDB. Проверьте адрес, доступность сервера и учётные данные.', { cause: error });
    }

    if (this.connection.getClient().writeConcern?.w === 0) {
      throw new Error('Для записи в MongoDB требуется подтверждение. Удалите параметр w=0 из URI.');
    }

    this.logger.info('Соединение с MongoDB установлено');
  }

  public async disconnect(): Promise<void> {
    await this.connection.close();
  }
}
