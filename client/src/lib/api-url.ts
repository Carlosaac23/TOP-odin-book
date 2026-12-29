import { LOCAL_API_ORIGIN, parseApiOrigin } from './api-origin.ts';

// Vite injects the validated public origin. Native Node tests use the local API.
declare const __API_ORIGIN__: string;
const apiOrigin = parseApiOrigin(
  typeof __API_ORIGIN__ === 'undefined' ? LOCAL_API_ORIGIN : __API_ORIGIN__
);

export function apiUrl(path: string): string {
  // Keep credentials confined to the configured backend, including when composing new endpoints.
  if (!path.startsWith('/api/') || path.includes('\\')) {
    throw new Error('API paths must start with /api/.');
  }
  const url = new URL(path, apiOrigin);
  if (url.origin !== apiOrigin || !url.pathname.startsWith('/api/')) {
    throw new Error('API paths must remain under /api/.');
  }
  return url.href;
}
