import { MAX_BIO_LENGTH, MAX_DISPLAY_NAME_LENGTH, MAX_PAGE_LIMIT } from './constants.js';

const INTEGER_PATTERN = /^\d+$/;

export interface Pagination {
  limit: number;
  offset: number;
}

export function parseId(value: unknown): number | null {
  if (typeof value !== 'string' || !INTEGER_PATTERN.test(value)) {
    return null;
  }

  const id = Number(value);

  return Number.isSafeInteger(id) && id > 0 ? id : null;
}

export function parseBody(value: unknown): string | null {
  const MAX_BODY_LENGTH = 200;

  if (typeof value !== 'string') {
    return null;
  }

  const trimmed = value.trim();

  if (trimmed.length === 0 || trimmed.length > MAX_BODY_LENGTH) {
    return null;
  }

  return trimmed;
}

export function parseBio(value: unknown): string | null {
  if (typeof value !== 'string') {
    return null;
  }

  const trimmed = value.trim();

  return trimmed.length > MAX_BIO_LENGTH ? null : trimmed;
}

export function parseDisplayName(value: unknown): string | null {
  if (typeof value !== 'string') {
    return null;
  }

  const trimmed = value.trim();

  if (trimmed.length === 0 || trimmed.length > MAX_DISPLAY_NAME_LENGTH) {
    return null;
  }

  return trimmed;
}

function parseQueryInteger(value: unknown): number | null {
  if (typeof value !== 'string' || !INTEGER_PATTERN.test(value)) {
    return null;
  }

  const parsed = Number(value);

  return Number.isSafeInteger(parsed) ? parsed : null;
}

export function parsePagination(
  query: Record<string, unknown>,
  defaultLimit: number
): Pagination | null {
  for (const [key, value] of Object.entries(query)) {
    if ((key !== 'limit' && key !== 'offset') || typeof value !== 'string') {
      return null;
    }
  }

  const rawLimit = query.limit;
  const rawOffset = query.offset;
  const limit = rawLimit === undefined ? defaultLimit : parseQueryInteger(rawLimit);
  const offset = rawOffset === undefined ? 0 : parseQueryInteger(rawOffset);

  if (limit === null || offset === null) {
    return null;
  }

  if (limit < 1 || limit > MAX_PAGE_LIMIT || offset < 0) {
    return null;
  }

  return { limit, offset };
}
