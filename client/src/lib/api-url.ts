import { parseApiOrigin } from './api-origin.ts';

// An empty origin keeps production requests on the frontend host.
declare const __API_ORIGIN__: string;
const configuredOrigin = typeof __API_ORIGIN__ === 'undefined' ? '' : __API_ORIGIN__;
const apiOrigin = configuredOrigin === '' ? '' : parseApiOrigin(configuredOrigin);

export function apiUrl(path: string): string {
  // Keep credentials confined to the configured backend, including when composing new endpoints.
  if (!path.startsWith('/api/') || path.includes('\\')) {
    throw new Error('API paths must start with /api/.');
  }
  const base = apiOrigin || 'https://same-origin.invalid';
  const url = new URL(path, base);
  if (url.origin !== base || !url.pathname.startsWith('/api/')) {
    throw new Error('API paths must remain under /api/.');
  }
  return apiOrigin ? url.href : `${url.pathname}${url.search}${url.hash}`;
}
