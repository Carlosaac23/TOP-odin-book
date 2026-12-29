export const POSTS_PAGE_SIZE = 20;
export const COMMENTS_PAGE_SIZE = 100;
export const USERS_PAGE_SIZE = 30;

export const currentUserQueryKey = ['current-user'] as const;
export const postListsQueryKey = ['post-lists'] as const;
export const feedQueryKey = ['post-lists', 'feed'] as const;
export const userPostsQueryKey = (userId: number) => ['post-lists', 'user', userId] as const;
export const commentsQueryKey = (postId: number) => ['comments', postId] as const;
export const usersQueryKey = ['users', 'list'] as const;
export const userProfileQueryKey = (userId: number) => ['users', 'profile', userId] as const;
export const followRequestsQueryKey = ['follow', 'requests'] as const;
