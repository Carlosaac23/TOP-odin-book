import { MAX_BIO_LENGTH, MAX_DISPLAY_NAME_LENGTH } from './constants.js';

export function parseId(value: unknown): number | null {
  if (typeof value !== 'string' || !/^\d+$/.test(value)) {
    return null;
  }

  const id = Number(value);

  return Number.isSafeInteger(id) && id > 0 ? id : null;
}

export function parseBody(value: unknown): string | null {
  const MAX_BODY_LENGTH = 1200;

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

  return trimmed.length >= MAX_BIO_LENGTH ? null : trimmed;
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
