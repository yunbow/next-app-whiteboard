import { redirect, notFound } from "next/navigation";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { ProfileContent } from "@/features/user/components/ProfileContent";

export const metadata = { title: "プロフィール" };

export default async function UserProfilePage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const session = await auth();
  if (!session?.user?.id) redirect("/login");

  const [user, followerCount, followingCount, followRecord, publicBoards] = await Promise.all([
    prisma.user.findUnique({
      where: { id },
      select: {
        id: true,
        username: true,
        name: true,
        image: true,
        email: true,
        createdAt: true,
      },
    }),
    prisma.follow.count({ where: { followingId: id } }),
    prisma.follow.count({ where: { followerId: id } }),
    prisma.follow.findUnique({
      where: {
        followerId_followingId: { followerId: session.user.id, followingId: id },
      },
      select: { id: true },
    }),
    prisma.board.findMany({
      where: { ownerId: id, isPublic: true },
      orderBy: { updatedAt: "desc" },
      select: { id: true, title: true, description: true, updatedAt: true },
    }),
  ]);

  if (!user) notFound();

  const isOwnProfile = session.user.id === user.id;

  return (
    <div className="max-w-2xl pb-8">
      <ProfileContent
        user={user}
        isOwnProfile={isOwnProfile}
        followerCount={followerCount}
        followingCount={followingCount}
        isFollowing={!!followRecord}
        publicBoards={publicBoards}
      />
    </div>
  );
}
