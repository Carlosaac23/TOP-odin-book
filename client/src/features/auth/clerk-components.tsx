import type { ReactNode } from "react";
import {
  ClerkProvider,
  ClerkLoaded,
  ClerkLoading,
  ClerkFailed,
  SignIn,
  SignUp,
  useUser,
  useClerk,
} from "@clerk/react";
import { clerkAppearance } from "@/components/auth/clerk-appearance";
import { AuthError } from "@/components/auth/auth-error";
import { Button } from "@/components/ui/button";
import { clerkConfigured, publishableKey } from "./auth-config";

export function ClerkProviderBridge({ children }: { children: ReactNode }) {
  if (!clerkConfigured || !publishableKey) return children;

  return (
    <ClerkProvider
      publishableKey={publishableKey}
      appearance={clerkAppearance}
      signInUrl="/login"
      signUpUrl="/sign-up"
      signInFallbackRedirectUrl="/login"
      signUpFallbackRedirectUrl="/login"
    >
      {children}
    </ClerkProvider>
  );
}

function ClerkForm({ signUp }: { signUp: boolean }) {
  const { isSignedIn } = useUser();
  const { signOut } = useClerk();

  if (isSignedIn) {
    return (
      <div className="space-y-4 text-sm leading-relaxed">
        <p>
          Your Clerk session is ready. The API still uses the original GitHub session until the
          backend migration.
        </p>
        <Button variant="outline" onClick={() => void signOut({ redirectUrl: "/login" })}>
          Sign out of Clerk
        </Button>
      </div>
    );
  }

  return signUp ? (
    <SignUp routing="hash" signInUrl="/login" />
  ) : (
    <SignIn routing="hash" signUpUrl="/sign-up" />
  );
}

export function ClerkAccessBridge({ signUp = false }: { signUp?: boolean }) {
  if (!clerkConfigured) return null;

  return (
    <section aria-label={signUp ? "Clerk sign-up" : "Clerk sign-in"} className="mb-6 space-y-4">
      <p className="text-xs leading-relaxed text-ink-soft">
        Clerk preview. Enable GitHub as the only connection in your Clerk dashboard. API access
        still requires the existing GitHub sign-in below.
      </p>
      <ClerkLoading>
        <p role="status" className="text-sm text-ink-soft">
          Opening sign-in…
        </p>
      </ClerkLoading>
      <ClerkFailed>
        <AuthError />
      </ClerkFailed>
      <ClerkLoaded>
        <ClerkForm signUp={signUp} />
      </ClerkLoaded>
    </section>
  );
}
