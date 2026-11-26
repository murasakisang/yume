import { SignOutButton } from "@clerk/nextjs";
import { clerkEnabled } from "@/lib/clerk-config";
import { freeModelStatus } from "@/lib/free-model";
import { SiteFooter, SiteHeader } from "@/components/SiteHeader";
import { LogoutButton } from "@/components/LogoutButton";
import { SettingsForm } from "@/components/SettingsForm";

export const dynamic = "force-dynamic";

export default function SettingsPage() {
  return (
    <div className="min-h-dvh">
      <SiteHeader active="settings" />
      <main className="mx-auto max-w-2xl px-5 pb-10 pt-12 sm:px-8">
        <h1 className="font-serif text-[26px] tracking-[0.02em] text-paper">设置</h1>
        <p className="mt-2 text-[13px] leading-relaxed text-paper-dim">
          默认用本站免费通道，也可以换成你自己的模型。自己的 API Key 只保存在当前浏览器。
        </p>
        <div className="mt-9">
          <SettingsForm free={freeModelStatus()} />
        </div>
        <div className="mt-10 border-t border-[color-mix(in_oklab,var(--color-paper)_8%,transparent)] pt-6">
          {clerkEnabled() ? (
            <SignOutButton redirectUrl="/sign-in">
              <button type="button" className="text-[12.5px] text-paper-dim hover:underline">退出登录</button>
            </SignOutButton>
          ) : <LogoutButton />}
        </div>
      </main>
      <SiteFooter />
    </div>
  );
}
