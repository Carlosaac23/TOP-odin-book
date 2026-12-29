import { useMutation } from '@tanstack/react-query';
import { toast } from 'sonner';

import { getApiErrorMessage, logout } from '@/lib/api';
import { clearSession } from '@/lib/query-client';

export function useLogout() {
  return useMutation({
    mutationFn: logout,
    onSuccess: () => {
      clearSession();
      toast.success('Signed out.');
    },
    onError: error => toast.error(getApiErrorMessage(error)),
  });
}
