import { Button } from '@/components/ui/button';
import { useApiMutation } from '@/hooks/use-api-mutation';
import { followUser, type UserProfile } from '@/lib/api';

import { refreshPeople } from './refresh-people';

export function FollowButton({
  user,
  currentUserId,
}: {
  user: UserProfile;
  currentUserId: number;
}) {
  const follow = useApiMutation(followUser, refreshPeople, 'Follow request sent.');
  if (user.id === currentUserId) return null;
  if (user.followStatus)
    return (
      <span className='text-xs text-muted-foreground'>
        {user.followStatus === 'ACCEPTED' ? 'Following' : 'Request pending'}
      </span>
    );
  return (
    <Button
      variant='outline'
      disabled={follow.isPending}
      onClick={() => void follow.submit(user.id)}
    >
      {follow.isPending ? 'Sending…' : 'Follow'}
    </Button>
  );
}
