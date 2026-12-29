import assert from 'node:assert/strict';
import { afterEach, mock, test } from 'node:test';

import {
  ApiError,
  createPost,
  deletePost,
  fetchCurrentUser,
  fetchFeed,
  fetchUserPosts,
  logout,
} from '../src/lib/api.ts';

const user = {
  id: 1,
  username: 'reader',
  displayName: 'Reader',
  avatarUrl: null,
  bio: '',
  createdAt: '2026-12-29T00:00:00Z',
};

afterEach(() => mock.restoreAll());

test('reads the current user from the API data envelope', async () => {
  mock.method(globalThis, 'fetch', async () => Response.json({ success: true, data: user }));
  assert.deepEqual(await fetchCurrentUser(), user);
});

test('an expired session returns null and an expired logout succeeds', async () => {
  mock.method(globalThis, 'fetch', async () =>
    Response.json({ success: false, message: 'Authentication required' }, { status: 401 })
  );
  assert.equal(await fetchCurrentUser(), null);
  await logout();
});

test('sends limit and offset to feed and profile lists', async () => {
  const paths: string[] = [];
  mock.method(globalThis, 'fetch', async (path: string) => {
    paths.push(path);
    return Response.json({ success: true, data: [] });
  });
  await fetchFeed({ limit: 20, offset: 40 });
  await fetchUserPosts(7, { limit: 20, offset: 20 });
  assert.deepEqual(paths, [
    '/api/posts?limit=20&offset=40',
    '/api/users/7/posts?limit=20&offset=20',
  ]);
});

test('publishes one body field without a title', async () => {
  mock.method(globalThis, 'fetch', async (path: string, options: RequestInit) => {
    assert.equal(path, '/api/posts');
    assert.equal(options.method, 'POST');
    assert.equal(new Headers(options.headers).get('Content-Type'), 'application/json');
    assert.deepEqual(JSON.parse(String(options.body)), { body: 'A thought' });
    return Response.json({ success: true, data: { id: 2, body: 'A thought' } }, { status: 201 });
  });
  assert.equal((await createPost('A thought')).id, 2);
});

test('accepts empty 204 responses for deletion', async () => {
  mock.method(globalThis, 'fetch', async () => new Response(null, { status: 204 }));
  assert.equal(await deletePost(2), undefined);
});

test('preserves server status, code and message on failure', async () => {
  mock.method(globalThis, 'fetch', async () =>
    Response.json(
      {
        success: false,
        message: 'Post not found',
        error: { code: 'NOT_FOUND' },
      },
      { status: 404 }
    )
  );
  await assert.rejects(
    deletePost(9),
    error =>
      error instanceof ApiError &&
      error.status === 404 &&
      error.code === 'NOT_FOUND' &&
      error.message === 'Post not found'
  );
});

test('rejects HTML returned by a misconfigured API proxy', async () => {
  mock.method(globalThis, 'fetch', async () => new Response('<html>SPA fallback</html>'));
  await assert.rejects(fetchCurrentUser(), /unexpected response/);
});

test('distinguishes network errors from aborted requests', async () => {
  mock.method(globalThis, 'fetch', async () => {
    throw new TypeError('Failed to fetch');
  });
  await assert.rejects(
    fetchFeed({ limit: 20, offset: 0 }),
    error => error instanceof ApiError && error.code === 'NETWORK_ERROR'
  );
  mock.restoreAll();
  mock.method(globalThis, 'fetch', async () => {
    throw new DOMException('Cancelled', 'AbortError');
  });
  await assert.rejects(
    fetchCurrentUser(),
    error => error instanceof DOMException && error.name === 'AbortError'
  );
});
