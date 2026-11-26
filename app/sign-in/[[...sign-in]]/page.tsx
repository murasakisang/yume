import { SignIn } from "@clerk/nextjs";
import { redirect } from "next/navigation";
import { clerkEnabled } from "@/lib/clerk-config";

export const dynamic = "force-dynamic";

export default function AccountPage() {
  if (!clerkEnabled()) redirect("/login");
  return (
    <main className="mx-auto grid min-h-dvh max-w-md content-center justify-items-center px-5 py-10">
      <h1 className="mb-6 font-serif text-2xl text-paper">余白</h1>
      <SignIn signUpUrl="/sign-up" fallbackRedirectUrl="/" />
    </main>
  );
}
