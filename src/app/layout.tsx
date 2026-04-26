import type { Metadata, Viewport } from "next";
import { Geist, Geist_Mono, Noto_Sans_JP } from "next/font/google";
import "./globals.css";
import { Providers } from "@/components/common/Providers";
import { AppShell } from "@/components/common/AppShell";
import { Toaster } from "@/components/ui/sonner";
import { getServerTranslations, getServerLocale } from "@/lib/i18n/server";
import { CookieConsent } from "@/components/common/CookieConsent";
import { env } from "@/lib/config/env";

const APP_URL = env.NEXT_PUBLIC_APP_URL ?? "http://localhost:3000";
const SITE_NAME = "next-app-whiteboard";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});


const notoSansJp = Noto_Sans_JP({
  variable: "--font-noto-sans-jp",
  weight: ["400", "500", "700"],
  subsets: ["latin"],
  display: "swap",
  preload: false,
});
export async function generateMetadata(): Promise<Metadata> {
  const { t } = await getServerTranslations();

  return {
    metadataBase: new URL(APP_URL),
    title: { default: t("metadata.siteTitle"), template: `%s | ${SITE_NAME}` },
    description: t("metadata.siteDescription"),
    openGraph: {
      type: "website",
      siteName: SITE_NAME,
      url: APP_URL,
    },
    twitter: {
      card: "summary_large_image",
    },
    alternates: { canonical: "/" },
    robots: process.env.VERCEL_ENV === "production"
      ? { index: true, follow: true }
      : { index: false, follow: false },
    icons: {
      icon: [
        { url: "/favicon.png", type: "image/png", sizes: "32x32" },
      ],
      apple: [
        { url: "/apple-icon.png", type: "image/png", sizes: "180x180" },
      ],
    },
  };
}

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#ffffff" },
    { media: "(prefers-color-scheme: dark)", color: "#0a0a0a" },
  ],
};

export default async function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const locale = await getServerLocale();

  return (
    <html lang={locale} suppressHydrationWarning>
      <body
        className={`${geistSans.variable} ${geistMono.variable} ${notoSansJp.variable} antialiased`}
      >
        <Providers initialLocale={locale}>
          <AppShell>{children}</AppShell>
          <Toaster />
          <CookieConsent />
        </Providers>
      </body>
    </html>
  );
}
