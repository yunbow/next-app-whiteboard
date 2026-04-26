"use client";

import Link from "next/link";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Plus, LayoutDashboard, Users, Clock } from "lucide-react";
import { useTranslations } from "@/lib/i18n";

type Board = {
  id: string;
  title: string;
  description: string | null;
  isPublic: boolean;
  updatedAt: Date;
  owner: { name: string | null; username: string | null };
  _count: { members: number; objects: number };
};

type HomeContentProps = {
  userName: string | null | undefined;
  recentBoards: Board[];
  ownedCount: number;
  memberCount: number;
};

function formatRelativeDate(date: Date): string {
  const now = new Date();
  const diff = now.getTime() - new Date(date).getTime();
  const minutes = Math.floor(diff / 60000);
  const hours = Math.floor(diff / 3600000);
  const days = Math.floor(diff / 86400000);

  if (minutes < 1) return "たった今";
  if (minutes < 60) return `${minutes}分前`;
  if (hours < 24) return `${hours}時間前`;
  if (days < 7) return `${days}日前`;
  return new Date(date).toLocaleDateString();
}

export function HomeContent({
  userName,
  recentBoards,
  ownedCount,
  memberCount,
}: HomeContentProps) {
  const { t } = useTranslations();
  const totalBoards = ownedCount + memberCount;

  return (
    <div className="max-w-4xl pb-6 space-y-8">
      {/* Welcome */}
      <div>
        <h1 className="text-2xl font-bold">
          {t("home.welcome", { name: userName || t("common.nameNotSet") })}
        </h1>
        <p className="text-muted-foreground mt-1">{t("home.subtitle")}</p>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-3 gap-4">
        <Card>
          <CardContent className="pt-6">
            <div className="flex items-center gap-3">
              <LayoutDashboard className="h-5 w-5 text-primary" />
              <div>
                <p className="text-2xl font-bold">{ownedCount}</p>
                <p className="text-xs text-muted-foreground">{t("home.ownedBoards")}</p>
              </div>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-6">
            <div className="flex items-center gap-3">
              <Users className="h-5 w-5 text-primary" />
              <div>
                <p className="text-2xl font-bold">{memberCount}</p>
                <p className="text-xs text-muted-foreground">{t("home.sharedBoards")}</p>
              </div>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-6">
            <div className="flex items-center gap-3">
              <LayoutDashboard className="h-5 w-5 text-primary" />
              <div>
                <p className="text-2xl font-bold">{totalBoards}</p>
                <p className="text-xs text-muted-foreground">{t("home.totalBoards")}</p>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Quick Actions */}
      <div className="flex gap-3">
        <Link href="/boards/new">
          <Button>
            <Plus className="h-4 w-4 mr-2" />
            {t("home.createBoard")}
          </Button>
        </Link>
        <Link href="/boards">
          <Button variant="outline">{t("home.viewAllBoards")}</Button>
        </Link>
      </div>

      {/* Recent Boards */}
      <div>
        <h2 className="text-lg font-semibold mb-4 flex items-center gap-2">
          <Clock className="h-5 w-5" />
          {t("home.recentBoards")}
        </h2>
        {recentBoards.length === 0 ? (
          <Card>
            <CardContent className="py-12 text-center">
              <p className="text-muted-foreground mb-4">{t("home.noBoards")}</p>
              <Link href="/boards/new">
                <Button variant="outline">{t("home.createFirst")}</Button>
              </Link>
            </CardContent>
          </Card>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {recentBoards.map((board) => (
              <Link key={board.id} href={`/boards/${board.id}`}>
                <Card className="hover:bg-accent transition-colors cursor-pointer h-full">
                  <CardHeader className="pb-2">
                    <div className="flex items-start justify-between gap-2">
                      <CardTitle className="text-base truncate">{board.title}</CardTitle>
                      <span
                        className={`shrink-0 text-xs font-medium px-2 py-0.5 rounded-full ${
                          board.isPublic
                            ? "bg-green-100 text-green-700"
                            : "bg-gray-100 text-gray-500"
                        }`}
                      >
                        {board.isPublic ? t("board.public") : t("board.private")}
                      </span>
                    </div>
                  </CardHeader>
                  <CardContent>
                    {board.description && (
                      <p className="text-sm text-muted-foreground line-clamp-2 mb-3">
                        {board.description}
                      </p>
                    )}
                    <div className="flex items-center justify-between text-xs text-muted-foreground">
                      <span>{board._count.members + 1} {t("home.members")}</span>
                      <span>{formatRelativeDate(board.updatedAt)}</span>
                    </div>
                  </CardContent>
                </Card>
              </Link>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
