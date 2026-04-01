/** Vite exposes only variables prefixed with VITE_. */
export const clerkPublishableKey = import.meta.env.VITE_CLERK_PUBLISHABLE_KEY as
  | string
  | undefined;
