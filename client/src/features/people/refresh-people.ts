import { queryClient } from '@/lib/query-client';
import { followRequestsQueryKey, postListsQueryKey } from '@/lib/query-keys';

export async function refreshPeople() {
  await Promise.all([
    queryClient.invalidateQueries({ queryKey: ['users'] }),
    queryClient.invalidateQueries({ queryKey: followRequestsQueryKey }),
    queryClient.invalidateQueries({ queryKey: postListsQueryKey }),
  ]);
}
