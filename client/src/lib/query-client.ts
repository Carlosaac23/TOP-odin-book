import { MutationCache, QueryCache, QueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';

import { isUnauthorizedError } from './api.ts';
import { currentUserQueryKey } from './query-keys.ts';

export function clearSession() {
  // Cancelling first prevents an in-flight private query from repopulating the cache.
  void queryClient.cancelQueries();
  // Keep the observed session query alive so subscribers see the signed-out state.
  queryClient.setQueryData(currentUserQueryKey, null);
  queryClient.removeQueries({ predicate: query => query.queryKey[0] !== currentUserQueryKey[0] });
  queryClient.getMutationCache().clear();
}

function handleError(error: unknown) {
  if (isUnauthorizedError(error)) {
    const hadSession = Boolean(queryClient.getQueryData(currentUserQueryKey));
    clearSession();
    if (hadSession) toast.error('Your session expired. Sign in again to continue.');
  }
}

export const queryClient = new QueryClient({
  queryCache: new QueryCache({ onError: handleError }),
  mutationCache: new MutationCache({ onError: handleError }),
  defaultOptions: {
    queries: { retry: false, staleTime: 30_000 },
    mutations: { retry: false },
  },
});
