import { InlineError } from "@/components/feedback/inline-error";

export function AuthError() {
  return (
    <InlineError>
      Clerk couldn’t load. You can still continue with the existing GitHub sign-in below.
    </InlineError>
  );
}
