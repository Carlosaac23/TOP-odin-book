import { parseApiOrigin } from './api-origin.ts';

const hopByHopHeaders = [
  'connection',
  'keep-alive',
  'proxy-authenticate',
  'proxy-authorization',
  'te',
  'trailer',
  'transfer-encoding',
  'upgrade',
];

function stripHopByHop(headers: Headers): void {
  const nominated = headers.get('connection')?.split(',') ?? [];
  for (const name of [...nominated, ...hopByHopHeaders]) {
    headers.delete(name.trim());
  }
}

function sameOriginCookie(cookie: string): string {
  const [value, ...attributes] = cookie.split(';');
  const preserved = attributes.filter(attribute => !/^\s*(domain|samesite)\s*=/i.test(attribute));
  // OAuth returns through a top-level GitHub navigation; keep Secure and HttpOnly intact.
  const strict = attributes.some(attribute => /^\s*samesite\s*=\s*strict\s*$/i.test(attribute));
  return [value, ...preserved, ` SameSite=${strict ? 'Strict' : 'Lax'}`].join(';');
}

export async function proxyApi(request: Request, configuredOrigin: string): Promise<Response> {
  try {
    const origin = parseApiOrigin(configuredOrigin, 'API_ORIGIN');
    const incoming = new URL(request.url);
    // Assign pathname rather than resolving user input as a URL (including // and backslashes).
    const target = new URL(origin);
    target.pathname = incoming.pathname;
    target.search = incoming.search;

    const headers = new Headers(request.headers);
    stripHopByHop(headers);
    for (const name of [...headers.keys()]) {
      if (
        name === 'host' ||
        name === 'forwarded' ||
        name.startsWith('x-forwarded-') ||
        [
          'x-real-ip',
          'true-client-ip',
          'cf-connecting-ip',
          'cf-connecting-ipv6',
          'cf-pseudo-ipv4',
        ].includes(name)
      ) {
        headers.delete(name);
      }
    }
    headers.set('x-forwarded-proto', incoming.protocol.slice(0, -1));
    headers.set('cache-control', 'no-store');
    const upstream = new Request(target, request);
    const response = await fetch(
      new Request(upstream, { headers, redirect: 'manual', cache: 'no-store' })
    );
    const cookies = response.headers.getSetCookie();
    const responseHeaders = new Headers(response.headers);
    stripHopByHop(responseHeaders);
    responseHeaders.delete('set-cookie');
    for (const cookie of cookies) responseHeaders.append('set-cookie', sameOriginCookie(cookie));
    responseHeaders.set('cache-control', 'no-store');
    responseHeaders.set('cdn-cache-control', 'no-store');
    responseHeaders.set('cloudflare-cdn-cache-control', 'no-store');

    const location = responseHeaders.get('location');
    if (location) {
      const redirect = new URL(location, target);
      if (redirect.origin === origin) {
        responseHeaders.set(
          'location',
          `${incoming.origin}${redirect.pathname}${redirect.search}${redirect.hash}`
        );
      }
    }
    return new Response(response.body, {
      status: response.status,
      statusText: response.statusText,
      headers: responseHeaders,
    });
  } catch {
    return Response.json(
      { success: false, message: 'The API is temporarily unavailable.' },
      { status: 502, headers: { 'cache-control': 'no-store' } }
    );
  }
}
