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

  const [board, userRecord] = await Promise.all([
    prisma.board.findUnique({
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
    }),
    prisma.user.findUnique({
      where: { id: session.user.id },
      select: { plan: true },
    }),
  ]);

  if (!board) {
    notFound();
  }

  const isOwner = board.ownerId === session.user.id;
  const member = board.members.find((m) => m.userId === session.user.id);
  const isMember = isOwner || !!member;

  if (!isMember && !board.isPublic) {
    redirect("/boards");
  }

  const canEdit = isOwner || (member ? member.role !== "viewer" : false);
  const canJoinAsEditor = board.isPublic && board.publicRole === "editor" && !isMember;

  return (
    <WhiteboardClient
      boardId={board.id}
      boardTitle={board.title}
      boardDescription={board.description}
      userId={session.user.id}
      userName={session.user.name || session.user.email}
      userPlan={userRecord?.plan ?? "FREE"}
      initialObjects={board.objects}
      canEdit={canEdit}
      canJoinAsEditor={canJoinAsEditor}
      isOwner={isOwner}
      boardIsPublic={board.isPublic}
      boardPublicRole={board.publicRole}
    />
  );
}
