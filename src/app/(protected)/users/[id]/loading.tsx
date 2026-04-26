import { Skeleton } from "@/components/ui/skeleton";

export default function UserProfileLoading() {
  return (
    <div className="max-w-2xl pb-8 space-y-6">
      {/* Avatar + name */}
      <div className="flex items-center gap-4">
        <Skeleton className="h-20 w-20 rounded-full" />
        <div className="space-y-2">
          <Skeleton className="h-6 w-36" />
          <Skeleton className="h-4 w-24" />
        </div>
      </div>

      {/* Follow stats */}
      <div className="flex gap-6">
        <div className="space-y-1">
          <Skeleton className="h-5 w-8" />
          <Skeleton className="h-3 w-16" />
        </div>
        <div className="space-y-1">
          <Skeleton className="h-5 w-8" />
          <Skeleton className="h-3 w-16" />
        </div>
      </div>

      {/* Follow button */}
      <Skeleton className="h-10 w-28 rounded-lg" />
    </div>
  );
}
