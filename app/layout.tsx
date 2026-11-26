import { ClerkProvider } from "@clerk/nextjs";
import { zhCN } from "@clerk/localizations";
import { clerkEnabled } from "@/lib/clerk-config";
import type { Metadata, Viewport } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "余白 · AI 互动小说",
  description:
    "写下来的世界会回应你。挑一个世界进去，用一句话决定下一步；角色记得你做过什么，也会拒绝你。",
  openGraph: {
    title: "余白 · AI 互动小说",
    description: "挑一个世界进去，用一句话决定下一步。",
    type: "website",
  },
};

export const viewport: Viewport = {
  themeColor: "#0b0a0c",
  width: "device-width",
  initialScale: 1,
};

export default function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="zh-CN">
      <head>
        <link rel="stylesheet" href="/fonts/fonts.css" />
      </head>
      <body>
        {clerkEnabled() ? (
          <ClerkProvider localization={zhCN} signInUrl="/sign-in" signUpUrl="/sign-up" afterSignOutUrl="/sign-in">
            {children}
          </ClerkProvider>
        ) : children}
      </body>
    </html>
  );
}
