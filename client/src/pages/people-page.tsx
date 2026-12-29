import { useInfiniteQuery } from '@tanstack/react-query';
import { useDeferredValue, ViewTransition } from 'react';

import { EmptyContent, LoadingContent, QueryError } from '@/components/feedback/query-feedback';
import { Button } from '@/components/ui/button';
import { FollowButton } from '@/features/people/follow-button';
import { PersonLink } from '@/features/people/person-link';
import { fetchUsers } from '@/lib/api';
import { USERS_PAGE_SIZE, usersQueryKey } from '@/lib/query-keys';

export default function PeoplePage({ currentUserId }: { currentUserId: number }) {
  const query = useInfiniteQuery({
    queryKey: usersQueryKey,
    initialPageParam: 0,
    queryFn: ({ signal, pageParam }) =>
      fetchUsers({ limit: USERS_PAGE_SIZE, offset: pageParam }, signal),
    getNextPageParam: (last, _pages, offset) =>
      last.length === USERS_PAGE_SIZE ? offset + USERS_PAGE_SIZE : undefined,
  });
  const ready = useDeferredValue(!!query.data, !!query.data);
  const users = query.data?.pages.flat() ?? [];
  return (
    <>
      <h1 className='text-2xl font-semibold tracking-tight'>People</h1>
      <p className='mt-2 mb-7 text-sm text-muted-foreground'>
        Find a familiar voice. Follow requests bring you closer.
      </p>
      {query.isError && <QueryError error={query.error} retry={() => void query.refetch()} />}
      {query.isPending || (!!query.data && !ready) ? (
        <LoadingContent />
      ) : (
        <ViewTransition default='none' enter='page-enter'>
          <div>
            {!query.isError && !users.length && (
              <EmptyContent>No people to show yet. Check back soon.</EmptyContent>
            )}
            {users.map(user => (
              <div key={user.id} className='flex items-center justify-between gap-3 border-b py-5'>
                <PersonLink user={user} shared />
                <FollowButton user={user} currentUserId={currentUserId} />
              </div>
            ))}
            {query.hasNextPage && (
              <Button
                variant='outline'
                className='mt-6 w-full'
                disabled={query.isFetching}
                onClick={() => void query.fetchNextPage()}
              >
                {query.isFetchingNextPage ? 'Loading…' : 'Load more people'}
              </Button>
            )}
          </div>
        </ViewTransition>
      )}
    </>
  );
}
