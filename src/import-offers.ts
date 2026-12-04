import { createReadStream } from 'node:fs';
import chalk from 'chalk';
import { getErrorMessage } from './error-message.js';
import { parseOfferRow } from './offer-tsv.js';
import type { Offer } from './types/offer.js';

const JSON_INDENT = 2;

async function* readLines(filePath: string): AsyncGenerator<string, void, undefined> {
  const lineParts: string[] = [];

  for await (const chunk of createReadStream(filePath, { encoding: 'utf8' })) {
    let start = 0;
    let lineBreak = chunk.indexOf('\n');

    while (lineBreak !== -1) {
      lineParts.push(chunk.slice(start, lineBreak));
      yield lineParts.join('');
      lineParts.length = 0;
      start = lineBreak + 1;
      lineBreak = chunk.indexOf('\n', start);
    }

    if (start < chunk.length) {
      lineParts.push(chunk.slice(start));
    }
  }

  if (lineParts.length > 0) {
    yield lineParts.join('');
  }
}

function parseLine(line: string, lineNumber: number): Offer {
  try {
    return parseOfferRow(line);
  } catch (error) {
    throw new Error(`Строка ${lineNumber}: ${getErrorMessage(error)}`, { cause: error });
  }
}

export async function* importOffers(filePath: string): AsyncGenerator<string, void, undefined> {
  let lineNumber = 0;
  let offerCount = 0;

  for await (const line of readLines(filePath)) {
    lineNumber++;

    if (!line.trim()) {
      continue;
    }

    const offer = parseLine(line, lineNumber);
    yield chalk.cyan(JSON.stringify(offer, null, JSON_INDENT));
    offerCount++;
  }

  yield chalk.green(`Обработано предложений: ${offerCount}`);
}
