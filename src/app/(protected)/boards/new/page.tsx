import { auth } from "@/lib/auth";
import { redirect } from "next/navigation";
import { prisma } from "@/lib/prisma";
import Link from "next/link";
import { PLAN_LIMITS } from "@/lib/stripe/plan-limits";
import { NewBoardForm } from "./NewBoardForm";

export default async function NewBoardPage() {
  const session = await auth();
  if (!session) redirect("/login");

  const [userRecord, ownedCount] = await Promise.all([
    prisma.user.findUnique({
      where: { id: session.user.id },
      select: { plan: true },
    }),
    prisma.board.count({ where: { ownerId: session.user.id } }),
  ]);

  const plan = userRecord?.plan ?? "FREE";
  const limits = PLAN_LIMITS[plan];
  const isAtLimit = limits.maxBoards !== Infinity && ownedCount >= limits.maxBoards;

  if (isAtLimit) {
    return (
      <div className="min-h-screen p-8">
        <div className="max-w-2xl mx-auto space-y-6">
          <h1 className="text-3xl font-bold">新しいボードを作成</h1>
          <div className="rounded-lg border border-amber-200 bg-amber-50 dark:bg-amber-950/20 p-6 space-y-4">
            <p className="font-semibold text-amber-800 dark:text-amber-300">
              ボードの作成上限（{limits.maxBoards}枚）に達しています
            </p>
            <p className="text-sm text-amber-700 dark:text-amber-400">
              プランをアップグレードするか、既存のボードを削除してください。
            </p>
            <div className="flex gap-3">
              <Link
                href="/settings/billing"
                className="px-4 py-2 bg-amber-500 text-white rounded-md hover:bg-amber-600 text-sm font-medium"
              >
                プランをアップグレード
              </Link>
              <Link
                href="/boards"
                className="px-4 py-2 border rounded-md hover:bg-muted text-sm"
              >
                ボード一覧に戻る
              </Link>
            </div>
          </div>
        </div>
      </div>
    );
  }

  const maxLabel = limits.maxBoards === Infinity ? "無制限" : String(limits.maxBoards);

  return (
    <div className="min-h-screen p-8">
      <div className="max-w-2xl mx-auto">
        <h1 className="text-3xl font-bold mb-2">新しいボードを作成</h1>
        <p className="text-sm text-muted-foreground mb-8">
          {ownedCount} / {maxLabel} 枚使用中
        </p>
        <NewBoardForm />
      </div>
    </div>
  );
}
