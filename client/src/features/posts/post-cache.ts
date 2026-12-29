import type { InfiniteData } from '@tanstack/react-query';

import type { Post } from '@/lib/api';

import { queryClient } from '@/lib/query-client';
import { postListsQueryKey } from '@/lib/query-keys';

export function patchPost(id: number, update: (post: Post) => Post | null) {
  queryClient.setQueriesData<InfiniteData<Post[]>>(
    { queryKey: postListsQueryKey },
    old =>
      old && {
        ...old,
        pages: old.pages.map(page =>
          page.flatMap(post => (post.id === id ? (update(post) ?? []) : post))
        ),
      }
  );
}
export const refreshPosts = () => queryClient.invalidateQueries({ queryKey: postListsQueryKey });
