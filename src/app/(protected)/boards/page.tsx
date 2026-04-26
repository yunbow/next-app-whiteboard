import { auth } from "@/lib/auth";
import { redirect } from "next/navigation";
import { prisma } from "@/lib/prisma";
import Link from "next/link";
import { DriveDialog } from "@/features/board/components/DriveDialog";
import { PLAN_LIMITS } from "@/lib/stripe/plan-limits";
import { BoardListControls, type FilterValue, type SortValue } from "@/features/board/components/BoardListControls";
import { BoardPagination } from "@/features/board/components/BoardPagination";
import { Suspense } from "react";
import type { Prisma } from "@prisma/client";

const PAGE_SIZE = 12;

function resolveWhere(
  userId: string,
  filter: FilterValue
): Prisma.BoardWhereInput {
  const membership = { members: { some: { userId } } };
  switch (filter) {
    case "owned":
      return { ownerId: userId };
    case "shared":
      return { ownerId: { not: userId }, ...membership };
    case "public":
      return { isPublic: true, OR: [{ ownerId: userId }, membership] };
    case "private":
      return { isPublic: false, OR: [{ ownerId: userId }, membership] };
    default:
      return { OR: [{ ownerId: userId }, membership] };
  }
}

function resolveOrderBy(sort: SortValue): Prisma.BoardOrderByWithRelationInput {
  switch (sort) {
    case "updatedAt_asc":  return { updatedAt: "asc" };
    case "createdAt_desc": return { createdAt: "desc" };
    case "createdAt_asc":  return { createdAt: "asc" };
    case "title_asc":      return { title: "asc" };
    case "title_desc":     return { title: "desc" };
    default:               return { updatedAt: "desc" };
  }
}

const VALID_FILTERS = new Set(["all", "owned", "shared", "public", "private"]);
const VALID_SORTS = new Set([
  "updatedAt_desc", "updatedAt_asc",
  "createdAt_desc", "createdAt_asc",
  "title_asc", "title_desc",
]);

export default async function BoardsPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string>>;
}) {
  const session = await auth();
  if (!session) {
    redirect("/login");
  }

  const params = await searchParams;
  const filter = (VALID_FILTERS.has(params.filter) ? params.filter : "all") as FilterValue;
  const sort = (VALID_SORTS.has(params.sort) ? params.sort : "updatedAt_desc") as SortValue;
  const page = Math.max(1, parseInt(params.page ?? "1", 10) || 1);

  const where = resolveWhere(session.user.id, filter);

  const [boards, totalCount, userRecord, ownedCount] = await Promise.all([
    prisma.board.findMany({
      where,
      orderBy: resolveOrderBy(sort),
      skip: (page - 1) * PAGE_SIZE,
      take: PAGE_SIZE,
      include: {
        owner: { select: { name: true, username: true } },
      },
    }),
    prisma.board.count({ where }),
    prisma.user.findUnique({
      where: { id: session.user.id },
      select: { plan: true },
    }),
    prisma.board.count({ where: { ownerId: session.user.id } }),
  ]);

  const plan = userRecord?.plan ?? "FREE";
  const limits = PLAN_LIMITS[plan];
  const isAtLimit = limits.maxBoards !== Infinity && ownedCount >= limits.maxBoards;
  const maxLabel = limits.maxBoards === Infinity ? "無制限" : String(limits.maxBoards);
  const totalPages = Math.ceil(totalCount / PAGE_SIZE);

  return (
    <div className="max-w-4xl pb-6">
      <div className="flex justify-between items-center mb-6">
        <div>
          <h1 className="text-3xl font-bold">マイボード</h1>
          <p className="text-sm text-muted-foreground mt-1">
            作成済み: {ownedCount} / {maxLabel}
            {isAtLimit && (
              <Link href="/settings/billing" className="ml-2 text-amber-600 hover:underline font-medium">
                上限に達しました → アップグレード
              </Link>
            )}
          </p>
        </div>
        <div className="flex gap-2">
          {limits.canUseDrive && <DriveDialog mode="load" />}
          {isAtLimit ? (
            <Link
              href="/settings/billing"
              className="px-4 py-2 bg-amber-500 text-white rounded-md hover:bg-amber-600"
            >
              プランをアップグレード
            </Link>
          ) : (
            <Link
              href="/boards/new"
              className="px-4 py-2 bg-primary text-primary-foreground rounded-md hover:opacity-90"
            >
              新規作成
            </Link>
          )}
        </div>
      </div>

      {/* フィルタ・ソートコントロール */}
      <div className="flex items-center justify-between mb-6">
        <Suspense>
          <BoardListControls filter={filter} sort={sort} />
        </Suspense>
        {totalCount > 0 && (
          <p className="text-sm text-muted-foreground">
            {totalCount} 件中 {(page - 1) * PAGE_SIZE + 1}–{Math.min(page * PAGE_SIZE, totalCount)} 件表示
          </p>
        )}
      </div>

      {boards.length === 0 ? (
        <div className="text-center py-12">
          <p className="text-muted-foreground mb-4">
            {filter === "all" ? "まだボードがありません" : "条件に一致するボードがありません"}
          </p>
          {filter === "all" && (
            <Link href="/boards/new" className="text-primary hover:underline">
              最初のボードを作成する
            </Link>
          )}
        </div>
      ) : (
        <>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {boards.map((board) => (
              <Link
                key={board.id}
                href={`/boards/${board.id}`}
                className="border rounded-lg p-6 hover:shadow-lg transition-shadow bg-white"
              >
                <div className="flex items-start justify-between gap-2 mb-2">
                  <h2 className="text-xl font-semibold">{board.title}</h2>
                  <span
                    className={`shrink-0 text-xs font-medium px-2 py-0.5 rounded-full ${
                      board.isPublic
                        ? "bg-green-100 text-green-700"
                        : "bg-gray-100 text-gray-500"
                    }`}
                  >
                    {board.isPublic ? "公開" : "非公開"}
                  </span>
                </div>
                {board.description && (
                  <p className="text-sm text-muted-foreground mb-4">{board.description}</p>
                )}
                <div className="text-xs text-muted-foreground">
                  作成者: {board.owner.name || "名前未設定"}
                  {board.owner.username && <span className="ml-1">@{board.owner.username}</span>}
                </div>
              </Link>
            ))}
          </div>

          <Suspense>
            <BoardPagination currentPage={page} totalPages={totalPages} />
          </Suspense>
        </>
      )}
    </div>
  );
}
