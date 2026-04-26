import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";

// Edge Runtimeで動作するため、定数を定義
const LOCALE_COOKIE_NAME = "locale";
const DEFAULT_LOCALE = "en";
const SUPPORTED_LOCALES = ["ja", "en"];

/**
 * Accept-Languageヘッダーからロケールを検出
 * @param acceptLanguage Accept-Languageヘッダー値
 * @returns 検出されたロケール（デフォルトは英語）
 */
function detectLocaleFromAcceptLanguage(acceptLanguage: string | null): string {
  if (!acceptLanguage) {
    return DEFAULT_LOCALE;
  }

  // Accept-Language: ja,en-US;q=0.9,en;q=0.8 のような形式をパース
  const languages = acceptLanguage
    .split(",")
    .map((lang) => {
      const [code, qValue] = lang.trim().split(";q=");
      return {
        code: code.split("-")[0].toLowerCase(), // "en-US" -> "en"
        q: qValue ? parseFloat(qValue) : 1.0,
      };
    })
    .sort((a, b) => b.q - a.q);

  // サポートされている言語を優先度順に検索
  for (const { code } of languages) {
    if (SUPPORTED_LOCALES.includes(code)) {
      return code;
    }
  }

  return DEFAULT_LOCALE;
}

export async function middleware(request: NextRequest) {
  const response = NextResponse.next();

  // Request IDの生成と付与（トレーシング用）
  const requestId = crypto.randomUUID();
  response.headers.set("x-request-id", requestId);

  // ロケールCookieが未設定の場合、Accept-Languageヘッダーから検出して設定
  const localeCookie = request.cookies.get(LOCALE_COOKIE_NAME);
  if (!localeCookie) {
    const acceptLanguage = request.headers.get("accept-language");
    const detectedLocale = detectLocaleFromAcceptLanguage(acceptLanguage);
    // Cookie: 1年間有効
    response.cookies.set(LOCALE_COOKIE_NAME, detectedLocale, {
      path: "/",
      maxAge: 31536000,
      sameSite: "lax",
    });
  }

  // CSRF 対策: 状態変化を伴うメソッドの Origin/Referer チェック
  if (["POST", "PUT", "DELETE", "PATCH"].includes(request.method)) {
    const origin = request.headers.get("origin");
    const referer = request.headers.get("referer");
    const host = request.headers.get("host");

    const isValidOrigin = origin && origin.includes(host ?? "");
    const isValidReferer = referer && referer.includes(host ?? "");

    if (!isValidOrigin && !isValidReferer) {
      return NextResponse.json(
        { error: "Invalid origin or referer" },
        { status: 403 }
      );
    }
  }

  // CSP ヘッダーの追加
  const nonce = Buffer.from(crypto.randomUUID()).toString("base64");
  const cspHeader = `
    default-src 'self';
    script-src 'self' 'nonce-${nonce}' 'strict-dynamic' https: 'unsafe-inline';
    style-src 'self' 'unsafe-inline';
    img-src 'self' blob: data: https:;
    font-src 'self';
    object-src 'none';
    base-uri 'self';
    form-action 'self';
    frame-ancestors 'none';
    upgrade-insecure-requests;
  `
    .replace(/\s{2,}/g, " ")
    .trim();

  response.headers.set("Content-Security-Policy", cspHeader);
  response.headers.set("X-Nonce", nonce);

  // 認証チェックはレイアウトで行う（Edge Runtimeではセッションチェック不可）
  // NextAuth.js v5のセッショントークンをチェック
  const protectedPaths = ["/boards", "/settings"];
  const isProtectedPath = protectedPaths.some((path) =>
    request.nextUrl.pathname.startsWith(path)
  );

  if (isProtectedPath) {
    // セッショントークンの存在をチェック（簡易的な認証チェック）
    const sessionToken = request.cookies.get("authjs.session-token") || 
                        request.cookies.get("__Secure-authjs.session-token");
    
    if (!sessionToken) {
      const loginUrl = new URL("/login", request.url);
      loginUrl.searchParams.set("callbackUrl", request.nextUrl.pathname);
      return NextResponse.redirect(loginUrl);
    }
  }

  return response;
}

export const config = {
  matcher: [
    /*
     * 以下を除くすべてのパスにマッチ:
     * - api (APIルート)
     * - _next/static (静的ファイル)
     * - _next/image (画像最適化)
     * - favicon.ico (ファビコン)
     * - public フォルダ内のファイル
     */
    "/((?!api|_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp)$).*)",
  ],
};
