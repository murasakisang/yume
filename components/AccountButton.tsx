"use client";

import { Show, SignInButton, UserButton } from "@clerk/nextjs";

/**
 * Sign-in state in the header. Kept as its own client component so the
 * surrounding pages can stay server-rendered, and hidden entirely when Clerk
 * is not configured (the site then uses the shared password gate).
 */
export function AccountButton() {
  if (!process.env.NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY) return null;
  return (
    <>
      <Show when="signed-out">
        <SignInButton mode="modal">
          <button
            type="button"
            className="rounded-sm px-3 py-1.5 text-[13px] text-paper-dim transition-colors hover:text-paper"
          >
            登录
          </button>
        </SignInButton>
      </Show>
      <Show when="signed-in">
        <span className="ml-1.5 flex items-center">
          <UserButton
            appearance={{ elements: { avatarBox: "h-7 w-7" } }}
            userProfileMode="modal"
          />
        </span>
      </Show>
    </>
  );
}
