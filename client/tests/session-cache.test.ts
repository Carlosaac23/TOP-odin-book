import { QueryObserver } from '@tanstack/react-query';
import assert from 'node:assert/strict';
import { afterEach, test } from 'node:test';

import { ApiError } from '../src/lib/api.ts';
import { clearSession, queryClient } from '../src/lib/query-client.ts';
import { currentUserQueryKey } from '../src/lib/query-keys.ts';

afterEach(() => queryClient.clear());

test('logout preserves the observed session query and removes private caches', async () => {
  queryClient.setQueryData(currentUserQueryKey, { id: 1 });
  queryClient.setQueryData(['post-lists', 'feed'], { pages: [[]], pageParams: [0] });
  queryClient.setQueryData(['users', 'profile', 2], { id: 2 });
  const observer = new QueryObserver(queryClient, {
    queryKey: currentUserQueryKey,
    enabled: false,
  });
  const stop = observer.subscribe(() => {});
  try {
    clearSession();
    // Clearing the entire QueryClient would orphan this observer with its old user.
    assert.equal(observer.getCurrentResult().data, null);
    assert.deepEqual(
      queryClient
        .getQueryCache()
        .getAll()
        .map(query => query.queryKey),
      [currentUserQueryKey]
    );
    assert.equal(queryClient.getMutationCache().getAll().length, 0);
  } finally {
    stop();
  }
});

test('unauthorized private responses expire the active session and abort other requests', async () => {
  queryClient.setQueryData(currentUserQueryKey, { id: 1 });
  let aborted = false;
  const pending = queryClient
    .fetchQuery({
      queryKey: ['users', 'list'],
      queryFn: ({ signal }) =>
        new Promise(resolve => {
          signal.addEventListener('abort', () => {
            aborted = true;
            resolve([]);
          });
        }),
    })
    .catch(() => {});
  await assert.rejects(
    queryClient.fetchQuery({
      queryKey: ['post-lists', 'feed'],
      queryFn: async () => {
        throw new ApiError(401, 'Authentication required');
      },
    })
  );
  await pending;
  assert.equal(aborted, true);
  assert.equal(queryClient.getQueryData(currentUserQueryKey), null);
  assert.deepEqual(
    queryClient
      .getQueryCache()
      .getAll()
      .map(query => query.queryKey),
    [currentUserQueryKey]
  );
});
