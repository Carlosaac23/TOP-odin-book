import { create } from "zustand";

interface AuthStore {
  isSigningOut: boolean;
  setSigningOut: (isSigningOut: boolean) => void;
}

export const useAuthStore = create<AuthStore>()((set) => ({
  isSigningOut: false,
  setSigningOut: (isSigningOut) => set({ isSigningOut }),
}));
