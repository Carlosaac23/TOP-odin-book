import { useQuery } from '@tanstack/react-query';
import { useDeferredValue, useState, ViewTransition } from 'react';

import { LoadingContent, QueryError } from '@/components/feedback/query-feedback';
import { Button } from '@/components/ui/button';
import { FollowButton } from '@/features/people/follow-button';
import { PersonAvatar } from '@/features/people/person-link';
import { ProfileForm } from '@/features/people/profile-form';
import { PostList } from '@/features/posts/post-list';
import { fetchUser, type CurrentUser } from '@/lib/api';
import { formatJoinedDate } from '@/lib/formatting';
import { userProfileQueryKey } from '@/lib/query-keys';

export default function ProfilePage({
  userId,
  currentUser,
}: {
  userId: number;
  currentUser: CurrentUser;
}) {
  const query = useQuery({
    queryKey: userProfileQueryKey(userId),
    queryFn: ({ signal }) => fetchUser(userId, signal),
  });
  const [editing, setEditing] = useState(false);
  const ready = useDeferredValue(!!query.data, !!query.data);
  const user = query.data;
  // PostList always mounts alongside the profile query so both requests start together.
  return (
    <>
      {query.isError && <QueryError error={query.error} retry={() => void query.refetch()} />}
      {query.isPending || (!!user && !ready) ? (
        <LoadingContent />
      ) : (
        user && (
          <ViewTransition default='none' enter='page-enter'>
            <section className='mb-9'>
              <div className='flex items-center justify-between gap-4'>
                <PersonAvatar user={user} large shared />
                {user.id === currentUser.id ? (
                  !editing && (
                    <Button
                      variant='outline'
                      aria-expanded={editing}
                      onClick={() => setEditing(value => !value)}
                    >
                      Edit profile
                    </Button>
                  )
                ) : (
                  <FollowButton user={user} currentUserId={currentUser.id} />
                )}
              </div>
              <h1 className='mt-5 text-2xl font-semibold tracking-tight'>{user.displayName}</h1>
              <p className='mt-1 text-sm text-muted-foreground'>@{user.username}</p>
              {user.bio && <p className='mt-4 leading-relaxed whitespace-pre-wrap'>{user.bio}</p>}
              <p className='mt-4 text-xs text-muted-foreground'>
                Joined {formatJoinedDate(user.createdAt)}
              </p>
              {editing && user.id === currentUser.id && (
                <ProfileForm user={user} onClose={() => setEditing(false)} />
              )}
            </section>
          </ViewTransition>
        )
      )}
      <h2 className='mt-6 border-b pb-4 text-lg font-semibold'>Posts</h2>
      <PostList userId={userId} currentUserId={currentUser.id} />
    </>
  );
}
