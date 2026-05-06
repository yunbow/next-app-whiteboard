"use client";

import { useOptimistic, useTransition } from "react";
import Link from "next/link";
import { toast } from "sonner";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { useTranslations } from "@/lib/i18n";
import { toggleFollowAction } from "@/features/user/server/follow-actions";

type ProfileContentProps = {
  user: {
    id: string;
    username: string | null;
    name: string | null;
    image: string | null;
    email: string;
    createdAt: Date;
  };
  isOwnProfile: boolean;
  followerCount: number;
  followingCount: number;
  isFollowing: boolean;
};

function getImageUrl(src: string | null): string | undefined {
  if (!src) return undefined;
  if (src.startsWith("data:") || src.startsWith("http")) return src;
  if (src.startsWith("/uploads/")) return `/api/images${src.replace("/uploads/", "/")}`;
  if (src.startsWith("uploads/")) return `/api/images/${src.replace("uploads/", "")}`;
  return src;
}

export function ProfileContent({
  user,
  isOwnProfile,
  followerCount,
  followingCount,
  isFollowing,
}: ProfileContentProps) {
  const { t } = useTranslations();
  const [isPending, startTransition] = useTransition();
  const [optimistic, updateOptimistic] = useOptimistic(
    { isFollowing, followerCount },
    (state, action: "follow" | "unfollow") => ({
      isFollowing: action === "follow",
      followerCount: state.followerCount + (action === "follow" ? 1 : -1),
    }),
  );

  const handleToggleFollow = () => {
    const action = optimistic.isFollowing ? "unfollow" : "follow";
    startTransition(async () => {
      updateOptimistic(action);
      const result = await toggleFollowAction(user.id);
      if (!result.success) {
        toast.error(result.error);
      }
    });
  };

  const displayName = user.name || t("common.nameNotSet");
  const joinDate = new Date(user.createdAt).toLocaleDateString();

  return (
    <Card>
      <CardContent className="pt-6">
        {/* Header row: avatar + name + action button */}
        <div className="flex items-start gap-4 mb-4">
          <Avatar className="h-20 w-20 border-4 border-background">
            <AvatarImage src={getImageUrl(user.image)} />
            <AvatarFallback className="text-2xl">
              {user.name?.[0]?.toUpperCase() || "U"}
            </AvatarFallback>
          </Avatar>

          <div className="flex-1 min-w-0">
            <h1 className="text-xl font-bold truncate">{displayName}</h1>
            {user.username && (
              <p className="text-sm text-muted-foreground">@{user.username}</p>
            )}
            <p className="text-sm text-muted-foreground mt-1">
              {t("profile.registeredAt")}{joinDate}
            </p>
          </div>

          <div className="flex gap-2 shrink-0">
            {isOwnProfile ? (
              <Link href={`/users/${user.id}/edit`}>
                <Button variant="outline">{t("profile.editProfile")}</Button>
              </Link>
            ) : (
              <Button
                variant={optimistic.isFollowing ? "outline" : "default"}
                onClick={handleToggleFollow}
                disabled={isPending}
                className="min-w-[100px]"
              >
                {optimistic.isFollowing ? t("profile.unfollow") : t("profile.follow")}
              </Button>
            )}
          </div>
        </div>

        {/* Follow stats */}
        <div className="flex gap-6 py-3 border-t border-b mb-4">
          <div className="text-sm">
            <span className="font-bold">{optimistic.followerCount}</span>
            <span className="text-muted-foreground ml-1">{t("profile.followers")}</span>
          </div>
          <div className="text-sm">
            <span className="font-bold">{followingCount}</span>
            <span className="text-muted-foreground ml-1">{t("profile.following")}</span>
          </div>
        </div>

        {/* User info */}
        <div className="space-y-3">
          <div className="flex items-center gap-2">
            <span className="text-sm text-muted-foreground w-32">{t("profile.email")}</span>
            <span className="text-sm">{user.email}</span>
          </div>
          {user.username && (
            <div className="flex items-center gap-2">
              <span className="text-sm text-muted-foreground w-32">{t("profile.userId")}</span>
              <span className="text-sm">{user.username}</span>
            </div>
          )}
        </div>
      </CardContent>
    </Card>
  );
}
