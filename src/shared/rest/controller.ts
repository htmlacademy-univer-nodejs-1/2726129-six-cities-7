import type { Response, Router } from 'express';
import type { Route } from './route.js';

export interface Controller {
  readonly router: Router;
  addRoute(route: Route): void;
  send<T>(response: Response, statusCode: number, data: T): void;
  sendOk<T>(response: Response, data: T): void;
  sendCreated<T>(response: Response, data: T): void;
  sendNoContent(response: Response): void;
}
