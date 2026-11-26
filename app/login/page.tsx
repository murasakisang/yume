import { redirect } from "next/navigation";
import { clerkEnabled } from "@/lib/clerk-config";
import { LoginForm } from "@/components/LoginForm";

export const dynamic = "force-dynamic";

export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<{ next?: string | string[] }>;
}) {
  if (clerkEnabled()) redirect("/sign-in");
  const { next } = await searchParams;
  // Only ever bounce back to a path on this host.
  const target =
    typeof next === "string" && /^\/(?![\/\\])/.test(next) && !/[\u0000-\u001f]/.test(next)
      ? next
      : "/";

  return (
    <div className="mx-auto flex min-h-dvh max-w-md flex-col justify-center px-6">
      <p className="font-serif text-[19px] tracking-[0.16em] text-paper">余白</p>
      <h1 className="mt-6 font-serif text-[1.9rem] leading-tight text-paper">
        今晚想进哪个世界？
      </h1>
      <p className="mt-3 text-[13.5px] leading-[1.9] text-paper-dim">
        这个站还在内部测试，先设个门。输一次密码，之后三十天不用再输。
      </p>
      <LoginForm next={target} />
    </div>
  );
}
