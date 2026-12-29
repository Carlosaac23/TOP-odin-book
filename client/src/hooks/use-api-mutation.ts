import { useMutation } from '@tanstack/react-query';
import { useRef } from 'react';
import { toast } from 'sonner';

import { getApiErrorMessage, isUnauthorizedError } from '@/lib/api';
import { queryClient } from '@/lib/query-client';
import { currentUserQueryKey } from '@/lib/query-keys';

export function useApiMutation<T, V>(
  mutationFn: (value: V) => Promise<T>,
  onSuccess: (data: T, value: V) => void | Promise<void>,
  message?: string
) {
  const lock = useRef(false);
  const mutation = useMutation({
    mutationFn,
    onSuccess: async (data, value) => {
      if (!queryClient.getQueryData(currentUserQueryKey)) return;
      await onSuccess(data, value);
      if (message) toast.success(message);
    },
    onError: error => {
      if (!isUnauthorizedError(error)) toast.error(getApiErrorMessage(error));
    },
  });
  async function submit(value: V) {
    if (lock.current) return false;
    lock.current = true;
    try {
      await mutation.mutateAsync(value);
      return true;
    } catch {
      return false;
    } finally {
      lock.current = false;
    }
  }
  return { ...mutation, submit };
}
