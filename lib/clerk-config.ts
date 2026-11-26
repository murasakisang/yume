export const clerkOrigin = process.env.CLERK_APP_ORIGIN || "https://story.murasaki.loc.cc";

/** Origins the app may be served from: the public domain, plus local test ports. */
export function clerkOrigins(): string[] {
  const extra = (process.env.CLERK_EXTRA_ORIGINS || "")
    .split(",")
    .map((value) => value.trim())
    .filter(Boolean);
  return [...new Set([clerkOrigin, ...extra])];
}

export function clerkEnabled(): boolean {
  return Boolean(process.env.NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY && process.env.CLERK_SECRET_KEY);
}
