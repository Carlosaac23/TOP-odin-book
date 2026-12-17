import type { HttpBindings } from '@hono/node-server';

import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import type { User } from '../generated/prisma/client.js';

import { createApp } from '../src/app.js';

const testUser: User = {
  id: 7,
  githubId: 'github-7',
  username: 'octocat',
  displayName: 'The Octocat',
  bio: 'bio',
  avatarUrl: 'https://example.com/avatar.png',
  createdAt: new Date('2026-01-01T00:00:00.000Z'),
};

describe('Hono app', () => {
  it('GET /api/health returns 200 when the database check succeeds', async () => {
    const app = createApp(async () => {});
    const response = await app.request('/api/health');

    assert.equal(response.status, 200);
    assert.deepEqual(await response.json(), { ok: true, db: 'up' });
  });

  it('GET /api/health returns 503 when the database check fails', async () => {
    const app = createApp(async () => {
      throw new Error('database down');
    });
    const originalError = console.error;

    console.error = () => {};

    try {
      const response = await app.request('/api/health');

      assert.equal(response.status, 503);
      assert.deepEqual(await response.json(), { ok: false, db: 'down' });
    } finally {
      console.error = originalError;
    }
  });

  it('GET /api/auth/me returns 401 without an authenticated user', async () => {
    const app = createApp(async () => {});
    const response = await app.request('/api/auth/me');

    assert.equal(response.status, 401);
    assert.deepEqual(await response.json(), { error: 'Unauthorized' });
  });

  it('GET /api/auth/me returns only the public user fields', async () => {
    const app = createApp(async () => {});
    const bindings = { incoming: { user: testUser } } as unknown as HttpBindings;
    const response = await app.request('/api/auth/me', undefined, bindings);

    assert.equal(response.status, 200);
    assert.deepEqual(await response.json(), {
      user: {
        id: testUser.id,
        username: testUser.username,
        displayName: testUser.displayName,
        bio: testUser.bio,
        avatarUrl: testUser.avatarUrl,
        createdAt: testUser.createdAt.toISOString(),
      },
    });
  });

  it('unknown routes return the JSON 404 response', async () => {
    const app = createApp(async () => {});
    const response = await app.request('/api/false-route');

    assert.equal(response.status, 404);
    assert.deepEqual(await response.json(), { error: 'Route not found' });
  });

  it('unexpected errors return 500 without leaking the error', async () => {
    const app = createApp(async () => {});
    const originalError = console.error;

    console.error = () => {};
    app.get('/test-error', () => {
      throw new Error('secret internal detail');
    });

    try {
      const response = await app.request('/test-error');
      const body = await response.text();

      assert.equal(response.status, 500);
      assert.deepEqual(JSON.parse(body), { error: 'Server error' });
      assert.equal(body.includes('secret internal detail'), false);
    } finally {
      console.error = originalError;
    }
  });
});
