import { auth } from "@/lib/auth";
import { redirect } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { notFound } from "next/navigation";
import { WhiteboardClient } from "./WhiteboardClient";

export default async function BoardPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const session = await auth();
  if (!session) {
    redirect("/login");
  }

  const { id } = await params;

  const board = await prisma.board.findUnique({
    where: { id },
    include: {
      owner: {
        select: {
          name: true,
          email: true,
        },
      },
      members: {
        include: {
          user: {
            select: {
              name: true,
              email: true,
            },
          },
        },
      },
      objects: {
        orderBy: {
          layer: "asc",
        },
      },
    },
  });

  if (!board) {
    notFound();
  }

  // アクセス権限チェック
  const hasAccess =
    board.ownerId === session.user.id ||
    board.members.some((member) => member.userId === session.user.id);

  if (!hasAccess) {
    redirect("/boards");
  }

  return (
    <WhiteboardClient
      boardId={board.id}
      boardTitle={board.title}
      boardDescription={board.description}
      userId={session.user.id}
      userName={session.user.name || session.user.email}
      initialObjects={board.objects}
    />
  );
}
