import { mkdir } from 'node:fs/promises';
import path from 'node:path';
import type { NextFunction, Request, RequestHandler, Response } from 'express';
import { StatusCodes } from 'http-status-codes';
import mime from 'mime-types';
import multer from 'multer';
import type { FileFilterCallback } from 'multer';
import { nanoid } from 'nanoid';
import { HttpError } from '../http-error.js';
import type { Middleware } from './middleware.js';

const MIDDLEWARE_NAME = 'UploadFileMiddleware';
const MAX_UPLOAD_FILE_SIZE_BYTES = 5 * 1024 * 1024;
const UNSUPPORTED_FILE_TYPE_MESSAGE = 'Неподдерживаемый формат файла.';
const EXTENSION_OVERRIDES: Readonly<Record<string, string>> = {
  jpeg: 'jpg',
};

function resolveFileExtension(mimeType: string): string | null {
  const detectedExtension = mime.extension(mimeType);
  if (!detectedExtension) {
    return null;
  }

  return EXTENSION_OVERRIDES[detectedExtension] ?? detectedExtension;
}

async function prepareUploadDirectory(
  directoryPath: string,
  callback: (error: Error | null, destination: string) => void,
): Promise<void> {
  try {
    await mkdir(directoryPath, { recursive: true });
    return callback(null, directoryPath);
  } catch (error) {
    return callback(error instanceof Error ? error : new Error(String(error)), '');
  }
}

export class UploadFileMiddleware implements Middleware {
  private readonly uploadSingleFile: RequestHandler;

  constructor(
    uploadDirectory: string,
    fieldName: string,
    allowedMimeTypes?: readonly string[],
    unsupportedFileTypeMessage: string = UNSUPPORTED_FILE_TYPE_MESSAGE,
  ) {
    const resolvedDirectory = path.resolve(uploadDirectory);
    const storage = multer.diskStorage({
      destination: (_request, _file, callback) => {
        void prepareUploadDirectory(resolvedDirectory, callback);
      },
      filename: (_request, file, callback) => {
        const fileExtension = resolveFileExtension(file.mimetype);
        if (!fileExtension) {
          callback(
            new HttpError(StatusCodes.BAD_REQUEST, unsupportedFileTypeMessage, MIDDLEWARE_NAME),
            '',
          );
          return;
        }

        const filename = nanoid();
        callback(null, `${filename}.${fileExtension}`);
      },
    });

    const fileFilter = (
      _request: Request,
      file: Express.Multer.File,
      callback: FileFilterCallback,
    ): void => {
      const isAllowedMimeType = !allowedMimeTypes || allowedMimeTypes.includes(file.mimetype);
      if (!isAllowedMimeType || !resolveFileExtension(file.mimetype)) {
        callback(new HttpError(StatusCodes.BAD_REQUEST, unsupportedFileTypeMessage, MIDDLEWARE_NAME));
        return;
      }

      callback(null, true);
    };

    this.uploadSingleFile = multer({
      storage,
      fileFilter,
      limits: { fileSize: MAX_UPLOAD_FILE_SIZE_BYTES },
    }).single(fieldName);
  }

  public execute(request: Request, response: Response, next: NextFunction): void {
    this.uploadSingleFile(request, response, next);
  }
}
