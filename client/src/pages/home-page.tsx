import { useLogout } from "../hooks/use-logout.ts";
import type { CurrentUser } from "../lib/api.ts";
import { useAuthStore } from "../stores/auth-store.ts";

interface HomePageProps {
  user: CurrentUser;
}

export default function HomePage({ user }: HomePageProps) {
  const logout = useLogout();
  const isSigningOut = useAuthStore((state) => state.isSigningOut);

  return (
    <main>
      <h1>Home</h1>
      <p>Signed in as {user.username}</p>
      <button type="button" onClick={() => logout.mutate()} disabled={isSigningOut}>
        {isSigningOut ? "Signing out…" : "Logout"}
      </button>
    </main>
  );
}
