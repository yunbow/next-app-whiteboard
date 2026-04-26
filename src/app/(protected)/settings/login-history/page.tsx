import { redirect } from "next/navigation";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { BackLink } from "@/components/common/BackLink";
import { BoardPagination } from "@/features/board/components/BoardPagination";
import { Suspense } from "react";
import { format } from "date-fns";
import { Monitor, Smartphone, Globe } from "lucide-react";

export const metadata = { title: "ログイン履歴" };

const PAGE_SIZE = 20;

function parseUserAgent(ua: string | null): { device: string; browser: string } {
  if (!ua) return { device: "不明", browser: "不明" };
  let browser = "不明";
  if (ua.includes("Edg/")) browser = "Edge";
  else if (ua.includes("Chrome/")) browser = "Chrome";
  else if (ua.includes("Firefox/")) browser = "Firefox";
  else if (ua.includes("Safari/") && !ua.includes("Chrome")) browser = "Safari";
  const isMobile = /Mobile|Android|iPhone|iPad/i.test(ua);
  return { device: isMobile ? "モバイル" : "デスクトップ", browser };
}

export default async function LoginHistoryPage({
  searchParams,
}: {
  searchParams: Promise<{ page?: string }>;
}) {
  const session = await auth();
  if (!session?.user?.id) redirect("/login");

  const { page: pageParam } = await searchParams;
  const page = Math.max(1, parseInt(pageParam ?? "1", 10) || 1);

  const where = { userId: session.user.id };

  const [histories, totalCount] = await Promise.all([
    prisma.loginHistory.findMany({
      where,
      orderBy: { createdAt: "desc" },
      skip: (page - 1) * PAGE_SIZE,
      take: PAGE_SIZE,
    }),
    prisma.loginHistory.count({ where }),
  ]);

  const totalPages = Math.ceil(totalCount / PAGE_SIZE);

  return (
    <div className="max-w-2xl pb-6">
      <BackLink href="/settings" label="設定に戻る" />
      <div className="flex items-center justify-between mb-6">
        <h1 className="text-2xl font-bold">ログイン履歴</h1>
        <p className="text-sm text-muted-foreground">全 {totalCount} 件</p>
      </div>
      <Card>
        <CardHeader>
          <CardTitle>最近のログイン</CardTitle>
        </CardHeader>
        <CardContent>
          {histories.length === 0 ? (
            <p className="text-muted-foreground">ログイン履歴はありません</p>
          ) : (
            <div className="space-y-4">
              {histories.map((h) => {
                const { device, browser } = parseUserAgent(h.userAgent);
                const isMobile = device === "モバイル";
                return (
                  <div key={h.id} className="flex items-start gap-3 py-3 border-b last:border-b-0">
                    <div className="mt-0.5 text-muted-foreground">
                      {isMobile ? <Smartphone className="h-5 w-5" /> : <Monitor className="h-5 w-5" />}
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="text-sm font-medium">{browser} / {device}</div>
                      <div className="flex items-center gap-3 mt-1 text-xs text-muted-foreground">
                        <span>{format(h.createdAt, "yyyy/MM/dd HH:mm")}</span>
                        {h.ipAddress && (
                          <span className="flex items-center gap-1">
                            <Globe className="h-3 w-3" />{h.ipAddress}
                          </span>
                        )}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </CardContent>
      </Card>

      <Suspense>
        <BoardPagination currentPage={page} totalPages={totalPages} />
      </Suspense>
    </div>
  );
}
