import { ViewTransition } from 'react';

import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { postListOptions } from '@/features/posts/post-list-options';
import { fetchUser, type UserSummary } from '@/lib/api';
import { initials } from '@/lib/formatting';
import { Link } from '@/lib/navigation';
import { queryClient } from '@/lib/query-client';
import { userProfileQueryKey } from '@/lib/query-keys';

export function PersonAvatar({
  user,
  shared = false,
  large = false,
}: {
  user: UserSummary;
  shared?: boolean;
  large?: boolean;
}) {
  const avatar = (
    <Avatar aria-hidden='true' className={large ? 'size-16' : 'size-10'}>
      <AvatarImage src={user.avatarUrl ?? undefined} alt='' />
      <AvatarFallback>{initials(user.displayName)}</AvatarFallback>
    </Avatar>
  );
  return shared ? (
    <ViewTransition name={`person-${user.id}`} default='none' share='avatar-handoff'>
      {avatar}
    </ViewTransition>
  ) : (
    avatar
  );
}

export function PersonLink({ user, shared = false }: { user: UserSummary; shared?: boolean }) {
  function prefetch() {
    void queryClient.prefetchQuery({
      queryKey: userProfileQueryKey(user.id),
      queryFn: ({ signal }) => fetchUser(user.id, signal),
    });
    void queryClient.prefetchInfiniteQuery(postListOptions(user.id));
  }
  return (
    <Link
      href={`/users/${user.id}`}
      onPointerEnter={prefetch}
      onFocus={prefetch}
      className='flex min-w-0 items-center gap-3 rounded-md'
    >
      <PersonAvatar user={user} shared={shared} />
      <span className='min-w-0'>
        <span className='block text-sm font-semibold'>{user.displayName}</span>
        <span className='block text-xs text-muted-foreground'>@{user.username}</span>
      </span>
    </Link>
  );
}
