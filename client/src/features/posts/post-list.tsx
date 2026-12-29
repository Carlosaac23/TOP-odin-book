import { useInfiniteQuery } from '@tanstack/react-query';
import { ViewTransition, useDeferredValue } from 'react';

import { EmptyContent, LoadingContent, QueryError } from '@/components/feedback/query-feedback';
import { Button } from '@/components/ui/button';
import { Link } from '@/lib/navigation';

import { PostCard } from './post-card';
import { postListOptions } from './post-list-options';

export function PostList({ currentUserId, userId }: { currentUserId: number; userId?: number }) {
  const query = useInfiniteQuery(postListOptions(userId));
  // Only the initial data reveal is deferred. Cached refreshes and actions remain immediate.
  const ready = useDeferredValue(!!query.data, !!query.data);
  const items = query.data?.pages.flat() ?? [];
  if (query.isPending || (!!query.data && !ready)) return <LoadingContent />;
  return (
    <ViewTransition enter='page-enter' default='none'>
      <div>
        {query.isError && <QueryError error={query.error} retry={() => void query.refetch()} />}
        {!query.isError && !items.length && (
          <EmptyContent>
            {userId ? (
              'No posts yet.'
            ) : (
              <>
                Your feed starts here. Share a thought or{' '}
                <Link className='underline' href='/people'>
                  find people to follow
                </Link>
                .
              </>
            )}
          </EmptyContent>
        )}
        {items.map(post => (
          <PostCard key={post.id} post={post} currentUserId={currentUserId} />
        ))}
        {query.hasNextPage && (
          <Button
            className='mt-6 w-full'
            variant='outline'
            disabled={query.isFetching}
            onClick={() => void query.fetchNextPage()}
          >
            {query.isFetchingNextPage ? 'Loading…' : 'Load more posts'}
          </Button>
        )}
        {!!items.length && !query.hasNextPage && (
          <p className='py-8 text-center text-xs text-muted-foreground'>You’re all caught up.</p>
        )}
      </div>
    </ViewTransition>
  );
}
