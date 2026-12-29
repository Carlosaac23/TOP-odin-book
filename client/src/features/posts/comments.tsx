import { useInfiniteQuery } from '@tanstack/react-query';

import { EmptyContent, LoadingContent, QueryError } from '@/components/feedback/query-feedback';
import { Button } from '@/components/ui/button';
import { PersonLink } from '@/features/people/person-link';
import { useApiMutation } from '@/hooks/use-api-mutation';
import { createComment, fetchComments } from '@/lib/api';
import { formatFullDate, formatRelativeTime } from '@/lib/formatting';
import { queryClient } from '@/lib/query-client';
import { COMMENTS_PAGE_SIZE, commentsQueryKey } from '@/lib/query-keys';

import { BodyForm } from './body-form';
import { patchPost, refreshPosts } from './post-cache';

export function Comments({ postId }: { postId: number }) {
  const comments = useInfiniteQuery({
    queryKey: commentsQueryKey(postId),
    initialPageParam: 0,
    queryFn: ({ signal, pageParam }) =>
      fetchComments(postId, { limit: COMMENTS_PAGE_SIZE, offset: pageParam }, signal),
    getNextPageParam: (last, _pages, offset) =>
      last.length === COMMENTS_PAGE_SIZE ? offset + COMMENTS_PAGE_SIZE : undefined,
  });
  const create = useApiMutation(
    (body: string) => createComment(postId, body),
    async () => {
      await queryClient.cancelQueries({ queryKey: ['post-lists'] });
      patchPost(postId, post => ({ ...post, comments: post.comments + 1 }));
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: commentsQueryKey(postId) }),
        refreshPosts(),
      ]);
    },
    'Comment added.'
  );
  const items = comments.data?.pages.flat() ?? [];
  return (
    <section aria-label='Comments' className='mt-5 space-y-5 border-t pt-5'>
      <h3 className='text-sm font-semibold'>Conversation</h3>
      {comments.isPending && <LoadingContent />}
      {comments.isError && (
        <QueryError error={comments.error} retry={() => void comments.refetch()} />
      )}
      {!comments.isPending && !comments.isError && !items.length && (
        <EmptyContent>Start the conversation with a comment.</EmptyContent>
      )}
      {items.map(comment => (
        <article key={comment.id} className='space-y-2 rounded-lg bg-muted/50 p-3'>
          <PersonLink user={comment.author} />
          <p className='text-sm leading-relaxed whitespace-pre-wrap'>{comment.body}</p>
          <time
            dateTime={comment.createdAt}
            title={formatFullDate(comment.createdAt)}
            className='text-xs text-muted-foreground'
          >
            {formatRelativeTime(comment.createdAt)}
          </time>
        </article>
      ))}
      {comments.hasNextPage && (
        <Button
          variant='outline'
          disabled={comments.isFetching}
          onClick={() => void comments.fetchNextPage()}
        >
          {comments.isFetchingNextPage ? 'Loading…' : 'Load more comments'}
        </Button>
      )}
      <BodyForm
        label='Your comment'
        action='Comment'
        comment
        pending={create.isPending}
        onSave={create.submit}
      />
    </section>
  );
}
