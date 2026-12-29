import type { RequestHandler } from 'express';

import { ResultType } from '@prisma/orm-framework/components/runtime';
import assert from 'node:assert/strict';
import { createHmac } from 'node:crypto';
import { describe, it } from 'node:test';
import request from 'supertest';

import { db } from '../src/prisma/db.js';

type User = ResultType<typeof db.orm.public.User>;

const testSessionSecret = 'test-session-secret-with-enough-entropy';

process.env.DATABASE_URL = 'postgresql://odin:odin@127.0.0.1:5432/odin_book_test';
process.env.SESSION_SECRET = testSessionSecret;
process.env.CLIENT_URL = 'http://localhost:3000';
process.env.GITHUB_CLIENT_ID = 'test-client-id';
process.env.GITHUB_CLIENT_SECRET = 'test-client-secret';
process.env.GITHUB_CALLBACK_URL = 'http://localhost:4000/api/auth/github/callback';

const { createApp } = await import('../src/app.js');

const testUser: User = {
  id: 7,
  githubId: 'github-7',
  username: 'octocat',
  displayName: 'The Octocat',
  bio: 'bio',
  avatarUrl: 'https://example.com/avatar.png',
  createdAt: new Date('2026-01-01T00:00:00.000Z'),
};

const fakeGuard: RequestHandler = (req, _res, next) => {
  req.user = testUser;
  next();
};

function signedSessionCookie(sid: string): string {
  const signature = createHmac('sha256', testSessionSecret)
    .update(sid)
    .digest('base64')
    .replace(/=+$/, '');

  return `connect.sid=${encodeURIComponent(`s:${sid}.${signature}`)}`;
}

describe('Express app', () => {
  it('GET /api/health returns 200 when the database check succeeds', async () => {
    const app = createApp(async () => {});
    const response = await request(app).get('/api/health');

    assert.equal(response.status, 200);
    assert.deepEqual(response.body, {
      success: true,
      message: 'Service is healthy',
      data: { db: 'up' },
    });
  });

  it('GET /api/health bypasses the session store even with a signed session cookie', async () => {
    const app = createApp(async () => {});
    const response = await request(app)
      .get('/api/health')
      .set('Cookie', signedSessionCookie('unreachable-session'));

    assert.equal(response.status, 200);
    assert.deepEqual(response.body, {
      success: true,
      message: 'Service is healthy',
      data: { db: 'up' },
    });
    assert.equal(response.headers['set-cookie'], undefined);
  });

  it('GET /api/health returns 503 when the database check fails', async () => {
    const app = createApp(async () => {
      throw new Error('database down');
    });
    const originalError = console.error;

    console.error = () => {};

    try {
      const response = await request(app).get('/api/health');

      assert.equal(response.status, 503);
      assert.deepEqual(response.body, {
        success: false,
        message: 'Database is unavailable',
        error: { code: 'SERVICE_UNAVAILABLE' },
      });
    } finally {
      console.error = originalError;
    }
  });

  it('GET /api/auth/me returns 401 without an authenticated user', async () => {
    const app = createApp(async () => {});
    const response = await request(app).get('/api/auth/me');

    assert.equal(response.status, 401);
    assert.deepEqual(response.body, {
      success: false,
      message: 'Authentication required',
      error: { code: 'UNAUTHORIZED' },
    });
  });

  it('GET /api/auth/me returns only the public user fields', async () => {
    const app = createApp(async () => {}, fakeGuard);
    const response = await request(app).get('/api/auth/me');

    assert.equal(response.status, 200);
    assert.deepEqual(response.body, {
      success: true,
      message: 'User profile retrieved successfully',
      data: {
        id: testUser.id,
        username: testUser.username,
        displayName: testUser.displayName,
        bio: testUser.bio,
        avatarUrl: testUser.avatarUrl,
        createdAt: testUser.createdAt.toISOString(),
      },
    });
    assert.equal('githubId' in response.body.data, false);
  });

  it('POST /api/posts rejects invalid bodies without touching the database', async () => {
    const app = createApp(async () => {}, fakeGuard);
    const invalidPayloads = [
      {},
      { body: null },
      { body: 42 },
      { body: ['not', 'a', 'string'] },
      { body: '' },
      { body: '   ' },
      { body: 'a'.repeat(1201) },
    ];

    for (const payload of invalidPayloads) {
      const response = await request(app).post('/api/posts').send(payload);

      assert.equal(response.status, 400);
      assert.deepEqual(response.body, {
        success: false,
        message: 'Body must be between 1 and 200 characters',
        error: { code: 'BAD_REQUEST' },
      });
    }
  });

  it('PUT /api/posts/:id rejects invalid ids and bodies without touching the database', async () => {
    const app = createApp(async () => {}, fakeGuard);

    for (const id of ['abc', '0', '-1', '1.5', '999999999999999999999']) {
      const response = await request(app).put(`/api/posts/${id}`).send({ body: 'Valid post body' });

      assert.equal(response.status, 400);
      assert.deepEqual(response.body, {
        success: false,
        message: 'Invalid post id',
        error: { code: 'BAD_REQUEST' },
      });
    }

    const invalidPayloads = [
      {},
      { body: null },
      { body: 42 },
      { body: '' },
      { body: '   ' },
      { body: 'a'.repeat(1201) },
    ];

    for (const payload of invalidPayloads) {
      const response = await request(app).put('/api/posts/1').send(payload);

      assert.equal(response.status, 400);
      assert.deepEqual(response.body, {
        success: false,
        message: 'Body must be between 1 and 200 characters',
        error: { code: 'BAD_REQUEST' },
      });
    }
  });

  it('unknown routes return the JSON 404 response', async () => {
    const app = createApp(async () => {});
    const response = await request(app).get('/api/false-route');

    assert.equal(response.status, 404);
    assert.deepEqual(response.body, {
      success: false,
      message: 'Route not found',
      error: { code: 'NOT_FOUND' },
    });
  });

  it('unexpected errors return 500 without leaking the error', async () => {
    const app = createApp(async () => {});
    const originalError = console.error;

    console.error = () => {};

    try {
      const response = await request(app)
        .post('/api/health')
        .set('Content-Type', 'application/json')
        .send('{"broken":');

      assert.equal(response.status, 500);
      assert.deepEqual(response.body, {
        success: false,
        message: 'Server error',
        error: { code: 'INTERNAL_SERVER_ERROR' },
      });
      assert.equal(response.text.includes('broken'), false);
      assert.equal(response.text.includes('JSON'), false);
    } finally {
      console.error = originalError;
    }
  });

  it('returns credentialed CORS headers only for the configured frontend', async () => {
    const app = createApp(async () => {});
    for (const origin of [
      'http://localhost:3000',
      'https://evil.example',
      'http://localhost:30000',
      'null',
    ]) {
      const response = await request(app).get('/api/health').set('Origin', origin);
      assert.equal(response.status, 200);
      assert.match(response.headers.vary, /Origin/);
      assert.equal(
        response.headers['access-control-allow-origin'],
        origin === 'http://localhost:3000' ? origin : undefined
      );
      assert.equal(
        response.headers['access-control-allow-credentials'],
        origin === 'http://localhost:3000' ? 'true' : undefined
      );
    }
  });

  it('preflights JSON mutations before authentication or the session store', async () => {
    const app = createApp(async () => {});
    for (const [path, method] of [
      ['/api/posts', 'POST'],
      ['/api/posts/1', 'PUT'],
      ['/api/posts/1', 'DELETE'],
      ['/api/users/me', 'PUT'],
      ['/api/follow/1', 'POST'],
      ['/api/auth/logout', 'POST'],
    ]) {
      const response = await request(app)
        .options(path)
        .set('Origin', 'http://localhost:3000')
        .set('Access-Control-Request-Method', method)
        .set('Access-Control-Request-Headers', 'content-type')
        .set('Cookie', signedSessionCookie('unreachable-session'));
      assert.equal(response.status, 204);
      assert.equal(response.headers['access-control-allow-origin'], 'http://localhost:3000');
      assert.equal(response.headers['access-control-allow-credentials'], 'true');
      assert.ok(response.headers['access-control-allow-methods'].split(',').includes(method));
      assert.match(response.headers['access-control-allow-headers'], /Content-Type/i);
      assert.equal(response.headers['set-cookie'], undefined);
    }
  });

  it('rejects foreign writes and preflights before parsing bodies or loading sessions', async () => {
    const app = createApp(async () => {});
    for (const origin of ['https://evil.example', 'null', 'http://localhost:4000']) {
      for (const method of ['post', 'put', 'delete', 'options'] as const) {
        const response = await request(app)
          [method]('/api/posts/1')
          .set('Origin', origin)
          .set('Cookie', signedSessionCookie('unreachable-session'))
          .set('Content-Type', 'application/json')
          .send('{"broken":');
        assert.equal(response.status, 403);
        assert.deepEqual(response.body, {
          success: false,
          message: 'Forbidden',
          error: { code: 'FORBIDDEN' },
        });
        assert.equal(response.headers['access-control-allow-origin'], undefined);
        assert.equal(response.headers['set-cookie'], undefined);
      }
    }
  });

  it('keeps CORS headers on authentication errors from the permitted frontend', async () => {
    const app = createApp(async () => {});
    const response = await request(app).get('/api/auth/me').set('Origin', 'http://localhost:3000');
    assert.equal(response.status, 401);
    assert.equal(response.headers['access-control-allow-origin'], 'http://localhost:3000');
  });

  it('trusts the immediate TLS ingress only in production', () => {
    const previous = process.env.NODE_ENV;
    try {
      process.env.NODE_ENV = 'production';
      assert.equal(createApp(async () => {}).get('trust proxy'), 1);
      process.env.NODE_ENV = 'development';
      assert.equal(createApp(async () => {}).get('trust proxy'), false);
    } finally {
      if (previous === undefined) delete process.env.NODE_ENV;
      else process.env.NODE_ENV = previous;
    }
  });
});
