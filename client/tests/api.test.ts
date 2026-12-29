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
  updatePost,
  likePost,
  unlikePost,
  createComment,
  updateCurrentUser,
  followUser,
  acceptFollowRequest,
  rejectFollowRequest,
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
    'http://localhost:4000/api/posts?limit=20&offset=40',
    'http://localhost:4000/api/users/7/posts?limit=20&offset=20',
  ]);
});

test('publishes one body field without a title', async () => {
  mock.method(globalThis, 'fetch', async (path: string, options: RequestInit) => {
    assert.equal(path, 'http://localhost:4000/api/posts');
    assert.equal(options.credentials, 'include');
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

test('rejects HTML returned by a misconfigured API endpoint', async () => {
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

test('all session and mutation requests carry cookies to the configured API', async () => {
  const calls: Array<{ path: string; method: string }> = [];
  mock.method(globalThis, 'fetch', async (path: string, options: RequestInit) => {
    assert.equal(options.credentials, 'include');
    assert.equal(new URL(path).origin, 'http://localhost:4000');
    calls.push({ path: new URL(path).pathname, method: options.method ?? 'GET' });
    return Response.json({ success: true, data: user });
  });
  await fetchCurrentUser();
  await logout();
  await createPost('Hello');
  await updatePost(2, 'Updated');
  await deletePost(2);
  await likePost(2);
  await unlikePost(2);
  await createComment(2, 'Comment');
  await updateCurrentUser({ displayName: 'Reader', bio: '' });
  await followUser(3);
  await acceptFollowRequest(4);
  await rejectFollowRequest(5);
  assert.deepEqual(calls, [
    { path: '/api/auth/me', method: 'GET' },
    { path: '/api/auth/logout', method: 'POST' },
    { path: '/api/posts', method: 'POST' },
    { path: '/api/posts/2', method: 'PUT' },
    { path: '/api/posts/2', method: 'DELETE' },
    { path: '/api/posts/2/like', method: 'POST' },
    { path: '/api/posts/2/like', method: 'DELETE' },
    { path: '/api/posts/2/comments', method: 'POST' },
    { path: '/api/users/me', method: 'PUT' },
    { path: '/api/follow/3', method: 'POST' },
    { path: '/api/follow/4/accept', method: 'POST' },
    { path: '/api/follow/5/reject', method: 'POST' },
  ]);
});
