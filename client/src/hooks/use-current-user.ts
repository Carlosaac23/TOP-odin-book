import { useQuery } from '@tanstack/react-query';

import type { CurrentUser } from '../lib/api.ts';

import { getCurrentUser } from '../lib/api.ts';

export type CurrentUserState =
  | { status: 'loading' }
  | { status: 'signed-out' }
  | { status: 'signed-in'; user: CurrentUser }
  | { status: 'error' };

export const currentUserQueryKey = ['current-user'];

export function useCurrentUser(): CurrentUserState {
  const { data, isPending, isError } = useQuery({
    queryKey: currentUserQueryKey,
    queryFn: getCurrentUser,
  });

  if (isPending) {
    return { status: 'loading' };
  }

  if (isError) {
    return { status: 'error' };
  }

  return data ? { status: 'signed-in', user: data } : { status: 'signed-out' };
}
