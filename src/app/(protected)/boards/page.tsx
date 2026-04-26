import { auth } from "@/lib/auth";
import { redirect } from "next/navigation";
import { prisma } from "@/lib/prisma";
import Link from "next/link";
import { DriveDialog } from "@/features/board/components/DriveDialog";

export default async function BoardsPage() {
  const session = await auth();
  if (!session) {
    redirect("/login");
  }

  const boards = await prisma.board.findMany({
    where: {
      OR: [
        { ownerId: session.user.id },
        {
          members: {
            some: {
              userId: session.user.id,
            },
          },
        },
      ],
    },
    orderBy: {
      updatedAt: "desc",
    },
    include: {
      owner: {
        select: {
          name: true,
          username: true,
        },
      },
    },
  });

  return (
    <div className="container max-w-4xl py-6">
      <div className="flex justify-between items-center mb-8">
        <h1 className="text-3xl font-bold">マイボード</h1>
        <div className="flex gap-2">
          <DriveDialog mode="load" />
          <Link
            href="/boards/new"
            className="px-4 py-2 bg-primary text-primary-foreground rounded-md hover:opacity-90"
          >
            新規作成
          </Link>
        </div>
      </div>

      {boards.length === 0 ? (
        <div className="text-center py-12">
          <p className="text-muted-foreground mb-4">
            まだボードがありません
          </p>
          <Link
            href="/boards/new"
            className="text-primary hover:underline"
          >
            最初のボードを作成する
          </Link>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {boards.map((board) => (
            <Link
              key={board.id}
              href={`/boards/${board.id}`}
              className="border rounded-lg p-6 hover:shadow-lg transition-shadow"
            >
              <h2 className="text-xl font-semibold mb-2">{board.title}</h2>
              {board.description && (
                <p className="text-sm text-muted-foreground mb-4">
                  {board.description}
                </p>
              )}
              <div className="text-xs text-muted-foreground">
                作成者: {board.owner.name || "名前未設定"}
                {board.owner.username && (
                  <span className="ml-1">@{board.owner.username}</span>
                )}
              </div>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}
