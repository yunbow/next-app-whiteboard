import { auth } from "@/lib/auth";
import { redirect } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { HomeContent } from "@/features/home/components/HomeContent";

export const metadata = { title: "ダッシュボード" };

export default async function DashboardPage() {
  const session = await auth();
  if (!session?.user?.id) redirect("/login");

  const userId = session.user.id;

  const [recentBoards, ownedCount, memberCount] = await Promise.all([
    prisma.board.findMany({
      where: {
        OR: [
          { ownerId: userId },
          { members: { some: { userId } } },
        ],
      },
      orderBy: { updatedAt: "desc" },
      take: 6,
      select: {
        id: true,
        title: true,
        description: true,
        isPublic: true,
        updatedAt: true,
        owner: { select: { name: true, username: true } },
        _count: { select: { members: true, objects: true } },
      },
    }),
    prisma.board.count({ where: { ownerId: userId } }),
    prisma.boardMember.count({ where: { userId } }),
  ]);

  return (
    <HomeContent
      userName={session.user.name}
      recentBoards={recentBoards}
      ownedCount={ownedCount}
      memberCount={memberCount}
    />
  );
}
