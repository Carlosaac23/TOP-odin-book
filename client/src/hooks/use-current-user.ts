import { useQuery } from '@tanstack/react-query';
import { useEffect } from 'react';

import { fetchCurrentUser, type CurrentUser } from '@/lib/api';
import { queryClient } from '@/lib/query-client';
import { currentUserQueryKey } from '@/lib/query-keys';

export type CurrentUserState =
  | { status: 'loading' }
  | { status: 'signed-out' }
  | { status: 'signed-in'; user: CurrentUser }
  | { status: 'error' };

export function useCurrentUser(): CurrentUserState {
  const { data, isPending, isError } = useQuery({
    queryKey: currentUserQueryKey,
    queryFn: ({ signal }) => fetchCurrentUser(signal),
    refetchInterval: 60_000,
  });

  useEffect(() => {
    if (data === null) {
      void queryClient.cancelQueries({ predicate: query => query.queryKey[0] !== 'current-user' });
      queryClient.removeQueries({ predicate: query => query.queryKey[0] !== 'current-user' });
      queryClient.getMutationCache().clear();
    }
  }, [data]);

  if (isPending) return { status: 'loading' };
  if (isError && data === undefined) return { status: 'error' };
  return data ? { status: 'signed-in', user: data } : { status: 'signed-out' };
}
