import assert from 'node:assert/strict';
import { afterEach, mock, test } from 'node:test';

import { proxyApi } from '../src/lib/api-proxy.ts';
import worker from '../src/worker.ts';

const origin = 'https://api.example.com';
const frontend = 'https://client.example';

afterEach(() => mock.restoreAll());

test('streams method, body, cookies, Origin and query to the fixed upstream without caching', async () => {
  mock.method(globalThis, 'fetch', async (request: Request) => {
    assert.equal(request.url, `${origin}/api/posts?next=https://evil.example&limit=20`);
    assert.equal(request.method, 'PUT');
    assert.equal(request.redirect, 'manual');
    assert.equal(request.cache, 'no-store');
    assert.equal(request.headers.get('cookie'), 'connect.sid=signed');
    assert.equal(request.headers.get('origin'), frontend);
    assert.equal(request.headers.get('content-type'), 'application/json');
    assert.equal(request.headers.get('cache-control'), 'no-store');
    assert.equal(request.headers.get('x-forwarded-proto'), 'https');
    for (const name of [
      'host',
      'connection',
      'x-hop',
      'forwarded',
      'x-forwarded-for',
      'x-forwarded-host',
      'x-real-ip',
      'cf-connecting-ip',
      'proxy-authorization',
      'transfer-encoding',
    ]) {
      assert.equal(request.headers.get(name), null, name);
    }
    assert.deepEqual(await request.json(), { body: 'Hello' });
    return new Response('created', {
      status: 201,
      headers: {
        'cache-control': 'public, max-age=9999',
        connection: 'x-response-hop',
        'x-response-hop': 'remove',
        'cdn-cache-control': 'public',
        'cloudflare-cdn-cache-control': 'public',
      },
    });
  });
  const response = await proxyApi(
    new Request(`${frontend}/api/posts?next=https://evil.example&limit=20`, {
      method: 'PUT',
      headers: {
        cookie: 'connect.sid=signed',
        origin: frontend,
        'content-type': 'application/json',
        host: 'evil.example',
        connection: 'x-hop',
        'x-hop': 'remove',
        forwarded: 'host=evil.example;proto=http',
        'x-forwarded-for': 'spoofed',
        'x-forwarded-host': 'evil.example',
        'x-forwarded-proto': 'http',
        'x-real-ip': 'spoofed',
        'cf-connecting-ip': 'spoofed',
        'proxy-authorization': 'secret',
        'transfer-encoding': 'chunked',
      },
      body: JSON.stringify({ body: 'Hello' }),
    }),
    origin
  );
  assert.equal(response.status, 201);
  assert.equal(await response.text(), 'created');
  for (const name of ['cache-control', 'cdn-cache-control', 'cloudflare-cdn-cache-control']) {
    assert.equal(response.headers.get(name), 'no-store');
  }
  assert.equal(response.headers.get('connection'), null);
  assert.equal(response.headers.get('x-response-hop'), null);
});

test('preserves separate session cookies, expiry commas and logout deletion attributes', async () => {
  const cookies = [
    'connect.sid=signed; Path=/; Domain=api.example.com; HttpOnly; Secure; SameSite=None',
    'oauth=state; Path=/api; HttpOnly; Secure; SameSite=Strict',
    'expired=; Expires=Thu, 01 Jan 1970 00:00:00 GMT; Max-Age=0; Path=/; Domain=.example.com; HttpOnly; Secure',
  ];
  const headers = new Headers();
  for (const cookie of cookies) headers.append('set-cookie', cookie);
  mock.method(globalThis, 'fetch', async () => new Response(null, { status: 204, headers }));
  const response = await proxyApi(
    new Request(`${frontend}/api/auth/logout`, {
      method: 'POST',
      headers: { cookie: 'connect.sid=signed' },
    }),
    origin
  );
  assert.equal(response.status, 204);
  assert.deepEqual(response.headers.getSetCookie(), [
    'connect.sid=signed; Path=/; HttpOnly; Secure; SameSite=Lax',
    cookies[1],
    'expired=; Expires=Thu, 01 Jan 1970 00:00:00 GMT; Max-Age=0; Path=/; HttpOnly; Secure; SameSite=Lax',
  ]);
});

test('returns GitHub redirects without following them or sending cookies to GitHub', async () => {
  const calls = mock.method(globalThis, 'fetch', async (request: Request) => {
    assert.equal(new URL(request.url).origin, origin);
    assert.equal(request.redirect, 'manual');
    return new Response(null, {
      status: 302,
      headers: { location: 'https://github.com/login/oauth/authorize?state=opaque' },
    });
  });
  const response = await proxyApi(
    new Request(`${frontend}/api/auth/github`, {
      headers: { cookie: 'connect.sid=signed' },
    }),
    origin
  );
  assert.equal(calls.mock.callCount(), 1);
  assert.equal(response.status, 302);
  assert.equal(
    response.headers.get('location'),
    'https://github.com/login/oauth/authorize?state=opaque'
  );
});

test('rewrites backend absolute and relative redirects but preserves frontend redirects', async () => {
  for (const [location, expected] of [
    [`${origin}/api/auth/me?check=1`, `${frontend}/api/auth/me?check=1`],
    ['/api/auth/me', `${frontend}/api/auth/me`],
    ['../me?check=1', `${frontend}/api/me?check=1`],
    [frontend, frontend],
  ]) {
    mock.method(
      globalThis,
      'fetch',
      async () => new Response(null, { status: 302, headers: { location } })
    );
    const response = await proxyApi(new Request(`${frontend}/api/auth/github`), origin);
    assert.equal(response.headers.get('location'), expected);
  }
});

test('rejects invalid configured origins and hides upstream errors without fetching arbitrary URLs', async () => {
  const calls = mock.method(globalThis, 'fetch', async () => {
    throw new Error('private upstream details');
  });
  for (const value of [
    '',
    '/api',
    'https://user:secret@api.example',
    'https://api.example/api',
    origin,
  ]) {
    const response = await proxyApi(new Request(`${frontend}/api`), value);
    assert.equal(response.status, 502);
    assert.equal(response.headers.get('cache-control'), 'no-store');
    assert.deepEqual(await response.json(), {
      success: false,
      message: 'The API is temporarily unavailable.',
    });
  }
  assert.equal(calls.mock.callCount(), 1);
});

test('never resolves a double-slash API path or query into an open proxy target', async () => {
  const calls = mock.method(globalThis, 'fetch', async (request: Request) => {
    assert.equal(new URL(request.url).origin, origin);
    return new Response(null, { status: 204 });
  });
  await proxyApi(
    new Request(`${frontend}/api//evil.example/path?url=https://evil.example`),
    origin
  );
  assert.equal(calls.mock.callCount(), 1);
});

test('worker handles /api and /api/* including HEAD, while other routes delegate to assets', async () => {
  const assets: string[] = [];
  const env = {
    API_ORIGIN: origin,
    ASSETS: {
      async fetch(request: Request) {
        assets.push(request.url);
        return new Response('SPA');
      },
    },
  };
  const calls = mock.method(globalThis, 'fetch', async (request: Request) => {
    assert.equal(request.method, 'HEAD');
    assert.equal(request.body, null);
    return new Response(null, { status: 204 });
  });
  for (const path of ['/api', '/api/health', '/api/missing']) {
    assert.equal(
      (await worker.fetch(new Request(`${frontend}${path}`, { method: 'HEAD' }), env)).status,
      204
    );
  }
  for (const path of ['/people', '/assets/app.js', '/api-other']) {
    assert.equal(await (await worker.fetch(new Request(`${frontend}${path}`), env)).text(), 'SPA');
  }
  assert.equal(calls.mock.callCount(), 3);
  assert.equal(assets.length, 3);
});
