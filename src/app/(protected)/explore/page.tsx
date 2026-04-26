import { auth } from "@/lib/auth";
import { redirect } from "next/navigation";
import { prisma } from "@/lib/prisma";
import Link from "next/link";
import { BoardPagination } from "@/features/board/components/BoardPagination";
import { Suspense } from "react";

export const metadata = { title: "検索" };

const PAGE_SIZE = 12;

export default async function ExplorePage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string; page?: string }>;
}) {
  const session = await auth();
  if (!session?.user?.id) redirect("/login");

  const { q, page: pageParam } = await searchParams;
  const query = q?.trim() ?? "";
  const page = Math.max(1, parseInt(pageParam ?? "1", 10) || 1);

  const where = {
    isPublic: true,
    ...(query
      ? {
          OR: [
            { title: { contains: query, mode: "insensitive" as const } },
            { description: { contains: query, mode: "insensitive" as const } },
          ],
        }
      : {}),
  };

  const [boards, totalCount] = await Promise.all([
    prisma.board.findMany({
      where,
      orderBy: { updatedAt: "desc" },
      skip: (page - 1) * PAGE_SIZE,
      take: PAGE_SIZE,
      select: {
        id: true,
        title: true,
        description: true,
        publicRole: true,
        updatedAt: true,
        owner: { select: { name: true, username: true } },
        _count: { select: { members: true } },
      },
    }),
    prisma.board.count({ where }),
  ]);

  const totalPages = Math.ceil(totalCount / PAGE_SIZE);

  return (
    <div className="max-w-4xl pb-6">
      <div className="mb-8">
        <h1 className="text-3xl font-bold mb-1">公開ボードを探す</h1>
        <p className="text-sm text-muted-foreground">他のユーザーが公開しているボードを閲覧・参加できます</p>
      </div>

      {/* 検索フォーム: submit でページを1に戻す */}
      <form method="get" className="mb-6">
        <div className="flex gap-2">
          <input
            type="text"
            name="q"
            defaultValue={query}
            placeholder="ボード名・説明で検索..."
            className="flex-1 border rounded-md px-4 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary"
          />
          <button
            type="submit"
            className="px-4 py-2 bg-primary text-primary-foreground rounded-md text-sm hover:opacity-90"
          >
            検索
          </button>
        </div>
      </form>

      {/* 件数 */}
      <div className="flex items-center justify-between mb-4">
        <p className="text-sm text-muted-foreground">
          {query ? `"${query}" の検索結果: ${totalCount} 件` : `公開ボード: ${totalCount} 件`}
        </p>
        {totalCount > 0 && (
          <p className="text-sm text-muted-foreground">
            {(page - 1) * PAGE_SIZE + 1}–{Math.min(page * PAGE_SIZE, totalCount)} 件表示
          </p>
        )}
      </div>

      {boards.length === 0 ? (
        <div className="text-center py-12">
          <p className="text-muted-foreground">
            {query ? "該当するボードが見つかりませんでした" : "現在公開されているボードはありません"}
          </p>
        </div>
      ) : (
        <>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {boards.map((board) => (
              <Link
                key={board.id}
                href={`/boards/${board.id}`}
                className="border rounded-lg p-5 hover:shadow-lg transition-shadow bg-white flex flex-col gap-2"
              >
                <div className="flex items-start justify-between gap-2">
                  <h2 className="text-base font-semibold leading-snug">{board.title}</h2>
                  <span
                    className={`shrink-0 text-xs font-medium px-2 py-0.5 rounded-full ${
                      board.publicRole === "editor"
                        ? "bg-blue-100 text-blue-700"
                        : "bg-green-100 text-green-700"
                    }`}
                  >
                    {board.publicRole === "editor" ? "編集参加可" : "閲覧"}
                  </span>
                </div>

                {board.description && (
                  <p className="text-sm text-muted-foreground line-clamp-2">{board.description}</p>
                )}

                <div className="mt-auto flex items-center justify-between text-xs text-muted-foreground pt-2">
                  <span>
                    {board.owner.name || "名前未設定"}
                    {board.owner.username && <span className="ml-1">@{board.owner.username}</span>}
                  </span>
                  <span>{new Date(board.updatedAt).toLocaleDateString()}</span>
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
