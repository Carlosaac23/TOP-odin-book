import { fetchFeed, fetchUserPosts, type Post } from '@/lib/api';
import { feedQueryKey, POSTS_PAGE_SIZE, userPostsQueryKey } from '@/lib/query-keys';

export function postListOptions(userId?: number) {
  return {
    queryKey: userId === undefined ? feedQueryKey : userPostsQueryKey(userId),
    initialPageParam: 0,
    queryFn: ({ signal, pageParam }: { signal: AbortSignal; pageParam: number }) =>
      userId === undefined
        ? fetchFeed({ limit: POSTS_PAGE_SIZE, offset: pageParam }, signal)
        : fetchUserPosts(userId, { limit: POSTS_PAGE_SIZE, offset: pageParam }, signal),
    getNextPageParam: (last: Post[], _pages: Post[][], offset: number) =>
      last.length === POSTS_PAGE_SIZE ? offset + POSTS_PAGE_SIZE : undefined,
  };
}
