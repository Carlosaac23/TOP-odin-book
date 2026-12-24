import { useMutation, useQueryClient } from "@tanstack/react-query";

import { logout } from "../lib/api.ts";
import { useAuthStore } from "../stores/auth-store.ts";

import { currentUserQueryKey } from "./use-current-user.ts";

export function useLogout() {
  const queryClient = useQueryClient();
  const setSigningOut = useAuthStore((state) => state.setSigningOut);

  return useMutation({
    mutationFn: logout,
    onMutate: async () => {
      setSigningOut(true);
      await queryClient.cancelQueries({ queryKey: currentUserQueryKey });
    },
    onSuccess: () => {
      queryClient.setQueryData(currentUserQueryKey, null);
    },
    onSettled: () => {
      setSigningOut(false);
    },
  });
}
