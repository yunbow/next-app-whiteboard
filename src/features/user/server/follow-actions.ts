"use server";

import { revalidatePath } from "next/cache";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export type FollowResult =
  | { success: true; isFollowing: boolean }
  | { success: false; error: string };

export async function toggleFollowAction(targetUserId: string): Promise<FollowResult> {
  const session = await auth();
  if (!session?.user?.id) return { success: false, error: "認証が必要です" };

  const currentUserId = session.user.id;
  if (currentUserId === targetUserId) {
    return { success: false, error: "自分自身はフォローできません" };
  }

  const existing = await prisma.follow.findUnique({
    where: {
      followerId_followingId: { followerId: currentUserId, followingId: targetUserId },
    },
    select: { id: true },
  });

  if (existing) {
    await prisma.follow.delete({ where: { id: existing.id } });
    revalidatePath(`/users/${targetUserId}`);
    return { success: true, isFollowing: false };
  }

  await prisma.follow.create({
    data: { followerId: currentUserId, followingId: targetUserId },
  });
  revalidatePath(`/users/${targetUserId}`);
  return { success: true, isFollowing: true };
}
