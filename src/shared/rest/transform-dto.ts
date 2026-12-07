import { plainToInstance } from 'class-transformer';
import type { ClassConstructor } from 'class-transformer';

type EntityWithId = {
  _id?: { toString(): string };
  id?: string;
};

export function extractEntityId({ obj: entity }: { obj?: EntityWithId | null }): string {
  if (!entity) {
    return '';
  }

  if (entity.id !== undefined) {
    return entity.id;
  }

  return entity._id ? entity._id.toString() : '';
}

export function fillDto<T, V>(dtoConstructor: ClassConstructor<T>, plainObject: V): T;
export function fillDto<T, V>(dtoConstructor: ClassConstructor<T>, plainObject: V[]): T[];
export function fillDto<T, V>(dtoConstructor: ClassConstructor<T>, plainObject: V | V[]): T | T[] {
  return plainToInstance(dtoConstructor, plainObject, { excludeExtraneousValues: true });
}
