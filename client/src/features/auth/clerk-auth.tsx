import { lazy, Suspense, type ReactNode } from "react";
import { clerkConfigured } from "./auth-config";

const ClerkProviderBridge = lazy(() =>
  import("./clerk-components").then((module) => ({ default: module.ClerkProviderBridge })),
);
const ClerkAccessBridge = lazy(() =>
  import("./clerk-components").then((module) => ({ default: module.ClerkAccessBridge })),
);

export function AuthProvider({ children }: { children: ReactNode }) {
  if (!clerkConfigured) return children;
  return (
    <Suspense
      fallback={
        <p role="status" className="book-frame py-12">
          Opening the almanac…
        </p>
      }
    >
      <ClerkProviderBridge>{children}</ClerkProviderBridge>
    </Suspense>
  );
}

export function ClerkAccess({ signUp = false }: { signUp?: boolean }) {
  if (!clerkConfigured) return null;
  return (
    <Suspense fallback={<p role="status">Opening sign-in…</p>}>
      <ClerkAccessBridge signUp={signUp} />
    </Suspense>
  );
}
