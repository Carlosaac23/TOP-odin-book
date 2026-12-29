export const LOCAL_API_ORIGIN = 'http://localhost:4000';

export function parseApiOrigin(value: unknown, variable = 'VITE_API_URL'): string {
  const message = `${variable} must be an HTTP(S) origin without /api, credentials, a query or a fragment.`;
  if (typeof value !== 'string' || !/^https?:\/\//i.test(value.trim())) throw new Error(message);

  let url: URL;
  try {
    url = new URL(value.trim());
  } catch {
    throw new Error(message);
  }

  if (
    !['http:', 'https:'].includes(url.protocol) ||
    url.username ||
    url.password ||
    url.pathname !== '/' ||
    url.search ||
    url.hash
  )
    throw new Error(message);

  return url.origin;
}
