"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";

export function LogoutButton() {
  const router = useRouter();
  const [busy, setBusy] = useState(false);

  async function logout() {
    setBusy(true);
    await fetch("/api/login", { method: "DELETE" });
    router.replace("/login");
    router.refresh();
  }

  return (
    <button
      type="button"
      onClick={logout}
      disabled={busy}
      className="text-[12.5px] text-paper-faint underline-offset-4 transition-colors hover:text-paper-dim hover:underline disabled:opacity-50"
    >
      {busy ? "正在退出…" : "退出登录"}
    </button>
  );
}
