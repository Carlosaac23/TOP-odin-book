export const publishableKey = import.meta.env.VITE_CLERK_PUBLISHABLE_KEY as string | undefined;

export const clerkConfigured = Boolean(
  publishableKey &&
  /^pk_(test|live)_/.test(publishableKey) &&
  !/your_|placeholder/i.test(publishableKey),
);
