"use client";

import { usePathname } from "next/navigation";
import { useSession } from "next-auth/react";
import { LPHeader, LPFooter } from "@/components/landing";
import { Sidebar } from "./Sidebar";
import { MobileNav } from "./MobileNav";
import { useTranslations } from "@/lib/i18n";

// LPページのパスリスト（ページ自体がLP用レイアウトを持つ）
const LP_PATHS = ["/"];

// LP風ヘッダーを使うページ（検索ボックスなし）
const LP_HEADER_PATHS = ["/login", "/register", "/terms", "/privacy", "/cookies", "/about"];

// 認証不要ページ（ログイン前でも表示）
const PUBLIC_PATHS = ["/login", "/register", "/terms", "/privacy", "/cookies", "/about"];

// サイドバーを表示しないページ（ボードエディタは独自レイアウト）
// /boards は一覧ページなのでサイドバーあり、/boards/[id] はエディタなのでサイドバーなし
const NO_SIDEBAR_PATTERN = /^\/boards\/[^/]+/;

function SkipLink() {
  const { t } = useTranslations();
  
  return (
    <a
      href="#main-content"
      className="sr-only focus:not-sr-only focus:absolute focus:top-4 focus:left-4 focus:z-50 focus:px-4 focus:py-2 focus:bg-primary focus:text-primary-foreground focus:rounded-md"
    >
      {t("accessibility.skipToContent")}
    </a>
  );
}

export function AppShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const { status } = useSession();

  const isLPPage = LP_PATHS.includes(pathname);
  const useLPHeader = LP_HEADER_PATHS.some(path => pathname.startsWith(path));
  const isPublicPage = PUBLIC_PATHS.some(path => pathname.startsWith(path));
  const noSidebar = NO_SIDEBAR_PATTERN.test(pathname);
  const isAuthenticated = status === "authenticated";
  const isLoading = status === "loading";

  // LPページ: ローディング中または未ログイン時はLP用レイアウト
  if (isLPPage) {
    if (isLoading) {
      // ローディング中はLPレイアウト（フラッシュ防止）
      return (
        <>
          <SkipLink />
          {children}
        </>
      );
    }
    if (!isAuthenticated) {
      return (
        <>
          <SkipLink />
          {children}
        </>
      );
    }
    // isAuthenticated の場合は /boards にリダイレクト（page.tsxで処理）
  }

  // セッション確認中（保護されたページ）: ローディング表示でフラッシュを防止
  if (isLoading && !isPublicPage) {
    return (
      <div className="flex min-h-screen items-center justify-center">
        <div className="animate-spin rounded-full h-8 w-8 border-2 border-primary border-t-transparent" />
      </div>
    );
  }

  // ログイン済み: サイドバー付きレイアウト（ボードページ以外）
  if (isAuthenticated && !noSidebar) {
    return (
      <>
        <SkipLink />
        <div className="flex min-h-screen">
          <Sidebar />
          <main id="main-content" className="flex-1 px-4 md:px-6 pt-4 pb-20 md:pb-6">
            {children}
          </main>
          <MobileNav />
        </div>
      </>
    );
  }

  // ログイン済み（ボードページ）: シンプルなレイアウト
  if (isAuthenticated) {
    return (
      <>
        <SkipLink />
        <main id="main-content" className="min-h-screen">
          {children}
        </main>
      </>
    );
  }

  // 未ログイン（login/register/legal）: LPヘッダー + コンテンツ + フッター
  if (useLPHeader) {
    return (
      <>
        <SkipLink />
        <div className="flex flex-col min-h-screen">
          <LPHeader />
          <main id="main-content" className="flex-1">{children}</main>
          <LPFooter />
        </div>
      </>
    );
  }

  // その他: コンテンツのみ
  return (
    <>
      <SkipLink />
      <main id="main-content">{children}</main>
    </>
  );
}
