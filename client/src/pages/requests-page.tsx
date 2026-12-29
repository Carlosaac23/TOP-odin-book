import { useQuery } from '@tanstack/react-query';
import { useDeferredValue, ViewTransition } from 'react';

import { EmptyContent, LoadingContent, QueryError } from '@/components/feedback/query-feedback';
import { Button } from '@/components/ui/button';
import { PersonLink } from '@/features/people/person-link';
import { refreshPeople } from '@/features/people/refresh-people';
import { useApiMutation } from '@/hooks/use-api-mutation';
import {
  acceptFollowRequest,
  rejectFollowRequest,
  fetchFollowRequests,
  type FollowRequest,
} from '@/lib/api';
import { followRequestsQueryKey } from '@/lib/query-keys';

function RequestRow({ request }: { request: FollowRequest }) {
  const respond = useApiMutation(
    async (accept: boolean) => {
      if (accept) await acceptFollowRequest(request.id);
      else await rejectFollowRequest(request.id);
    },
    refreshPeople,
    'Request updated.'
  );
  return (
    <article className='flex flex-wrap items-center justify-between gap-4 border-b py-5'>
      <PersonLink user={request.requester} shared />
      <div className='ml-auto flex gap-2'>
        <Button
          variant='outline'
          disabled={respond.isPending}
          onClick={() => void respond.submit(false)}
        >
          Reject
        </Button>
        <Button disabled={respond.isPending} onClick={() => void respond.submit(true)}>
          {respond.isPending ? 'Saving…' : 'Accept'}
        </Button>
      </div>
    </article>
  );
}
export default function RequestsPage() {
  const query = useQuery({
    queryKey: followRequestsQueryKey,
    queryFn: ({ signal }) => fetchFollowRequests(signal),
    refetchInterval: 30_000,
  });
  const ready = useDeferredValue(!!query.data, !!query.data);
  return (
    <>
      <h1 className='text-2xl font-semibold tracking-tight'>Follow requests</h1>
      <p className='mt-2 mb-7 text-sm text-muted-foreground'>
        These people would like to see your posts in their feed.
      </p>
      {query.isError && <QueryError error={query.error} retry={() => void query.refetch()} />}
      {query.isPending || (!!query.data && !ready) ? (
        <LoadingContent />
      ) : (
        <ViewTransition default='none' enter='page-enter'>
          <div>
            {!query.isError && !query.data?.length && (
              <EmptyContent>
                No pending requests. New follow requests will appear here.
              </EmptyContent>
            )}
            {query.data?.map(request => (
              <RequestRow key={request.id} request={request} />
            ))}
          </div>
        </ViewTransition>
      )}
    </>
  );
}
