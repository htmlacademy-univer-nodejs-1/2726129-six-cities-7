import type { NextFunction, Request, Response } from 'express';
import type { HttpMethod } from './http-method.js';

export interface Route {
  path: string;
  method: HttpMethod;
  handler: (request: Request, response: Response, next: NextFunction) => void | Promise<void>;
}
