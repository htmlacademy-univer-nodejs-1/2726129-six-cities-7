import { createReadStream } from 'node:fs';
import { inject, injectable } from 'inversify';
import type { Types } from 'mongoose';
import { getErrorMessage } from './error-message.js';
import type { NewOffer } from './modules/offer/offer-model.js';
import type { OfferService } from './modules/offer/offer-service.js';
import type { UserService } from './modules/user/user-service.js';
import { parseOfferRow } from './offer-tsv.js';
import { COMPONENT } from './shared/components.js';
import type { DatabaseClient } from './shared/database/database-client.js';
import type { Offer } from './types/offer.js';

type TsvLine = {
  data: Buffer;
  lineNumber: number;
};

const IMPORT_BATCH_SIZE = 500;
const TSV_BUFFER_LIMIT_MIB = 16;
const TSV_BUFFER_LIMIT_BYTES = TSV_BUFFER_LIMIT_MIB * 1024 ** 2;
const CARRIAGE_RETURN = 0x0d;

function joinLineParts(parts: Buffer[], byteLength: number): Buffer {
  return parts.length === 1 ? parts[0].subarray(0, byteLength) : Buffer.concat(parts, byteLength);
}

async function* readLines(filePath: string): AsyncGenerator<TsvLine, void, undefined> {
  const lineParts: Buffer[] = [];
  let lineNumber = 1;
  let lineBytes = 0;
  let endsWithCarriageReturn = false;

  for await (const chunk of createReadStream(filePath)) {
    let start = 0;

    while (start < chunk.length) {
      const lineBreak = chunk.indexOf('\n', start);
      const end = lineBreak === -1 ? chunk.length : lineBreak;
      const part = chunk.subarray(start, end);

      if (part.length > 0) {
        lineParts.push(part);
        lineBytes += part.length;
        endsWithCarriageReturn = part.at(-1) === CARRIAGE_RETURN;
      }

      const contentBytes = lineBytes - Number(endsWithCarriageReturn);
      if (contentBytes > TSV_BUFFER_LIMIT_BYTES) {
        throw new Error(`Строка ${lineNumber}: размер превышает ${TSV_BUFFER_LIMIT_MIB} МиБ.`);
      }

      if (lineBreak === -1) {
        break;
      }

      yield { data: joinLineParts(lineParts, contentBytes), lineNumber };
      lineNumber++;
      lineParts.length = 0;
      lineBytes = 0;
      endsWithCarriageReturn = false;
      start = lineBreak + 1;
    }
  }

  if (lineBytes > 0) {
    yield { data: joinLineParts(lineParts, lineBytes - Number(endsWithCarriageReturn)), lineNumber };
  }
}

function parseLine(line: string, lineNumber: number): Offer {
  try {
    return parseOfferRow(line);
  } catch (error) {
    throw new Error(`Строка ${lineNumber}: ${getErrorMessage(error)}`, { cause: error });
  }
}

async function* readOfferBatches(filePath: string): AsyncGenerator<Offer[], void, undefined> {
  let offers: Offer[] = [];
  let batchBytes = 0;

  for await (const { data, lineNumber } of readLines(filePath)) {
    const line = data.toString('utf8');
    if (!line.trim()) {
      continue;
    }

    offers.push(parseLine(line, lineNumber));
    batchBytes += data.length;

    if (offers.length === IMPORT_BATCH_SIZE || batchBytes >= TSV_BUFFER_LIMIT_BYTES) {
      yield offers;
      offers = [];
      batchBytes = 0;
    }
  }

  if (offers.length > 0) {
    yield offers;
  }
}

@injectable()
export class ImportOffers {
  constructor(
    @inject(COMPONENT.DatabaseClient) private readonly databaseClient: DatabaseClient,
    @inject(COMPONENT.UserService) private readonly userService: UserService,
    @inject(COMPONENT.OfferService) private readonly offerService: OfferService,
  ) {}

  public async execute(filePath: string, databaseUri: string): Promise<number> {
    try {
      await this.databaseClient.connect(databaseUri);
      let offerCount = 0;

      for await (const offers of readOfferBatches(filePath)) {
        offerCount += await this.saveBatch(offers);
      }

      return offerCount;
    } finally {
      await this.databaseClient.disconnect();
    }
  }

  private async saveBatch(offers: Offer[]): Promise<number> {
    const authorIds = new Map<string, Types.ObjectId>();
    const documents: NewOffer[] = [];

    for (const { author, ...offer } of offers) {
      const email = author.email.toLowerCase();
      let authorId = authorIds.get(email);

      if (!authorId) {
        const user = await this.userService.findOrCreate(author);
        authorId = user._id;
        authorIds.set(email, authorId);
      }

      documents.push({ ...offer, author: authorId });
    }

    return this.offerService.createMany(documents);
  }
}
