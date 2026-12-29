import assert from 'node:assert/strict';
import { test } from 'node:test';

import { parseApiOrigin } from '../src/lib/api-origin.ts';
import { apiUrl } from '../src/lib/api-url.ts';

test('accepts HTTP(S) origins with an optional trailing slash', () => {
  assert.equal(parseApiOrigin(' https://api.example.com/ '), 'https://api.example.com');
  assert.equal(parseApiOrigin('http://localhost:4000'), 'http://localhost:4000');
});

test('rejects absent or invalid API origins rather than falling back to the client', () => {
  for (const value of [
    undefined,
    '',
    '   ',
    '/api',
    'api.example.com',
    'https:api.example.com',
    'ftp://api.example.com',
    'https://user:password@api.example.com',
    'https://api.example.com/api',
    'https://api.example.com?token=private',
    'https://api.example.com/#fragment',
  ]) {
    assert.throws(() => parseApiOrigin(value), /VITE_API_URL/);
  }
});

test('builds the GitHub navigation URL and preserves endpoint query parameters', () => {
  assert.equal(apiUrl('/api/auth/github'), '/api/auth/github');
  assert.equal(apiUrl('/api/posts?limit=20&offset=40'), '/api/posts?limit=20&offset=40');
});

test('keeps requests under /api on the backend origin', () => {
  for (const path of [
    'https://evil.example/api/posts',
    '//evil.example/api/posts',
    '/api/../../private',
    '/api/%2e%2e/private',
    '/api/\\evil.example',
    '/login',
  ]) {
    assert.throws(() => apiUrl(path), /API paths/);
  }
});

test('uses an injected development origin instead of same-origin URLs', async () => {
  const globals = globalThis as typeof globalThis & { __API_ORIGIN__?: string };
  const previous = globals.__API_ORIGIN__;
  globals.__API_ORIGIN__ = 'https://api.example.com/';
  try {
    const configured = await import(
      new URL('../src/lib/api-url.ts?production-test', import.meta.url).href
    );
    assert.equal(configured.apiUrl('/api/auth/github'), 'https://api.example.com/api/auth/github');
  } finally {
    if (previous === undefined) delete globals.__API_ORIGIN__;
    else globals.__API_ORIGIN__ = previous;
  }
});

test('an explicit empty frontend origin uses same-origin without weakening the upstream parser', async () => {
  const globals = globalThis as typeof globalThis & { __API_ORIGIN__?: string };
  globals.__API_ORIGIN__ = '';
  try {
    const configured = await import(
      new URL('../src/lib/api-url.ts?same-origin-test', import.meta.url).href
    );
    assert.equal(configured.apiUrl('/api/auth/github'), '/api/auth/github');
    assert.throws(() => parseApiOrigin('', 'API_ORIGIN'), /API_ORIGIN/);
  } finally {
    delete globals.__API_ORIGIN__;
  }
});
