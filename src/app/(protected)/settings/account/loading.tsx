import { Skeleton } from "@/components/ui/skeleton";

export default function AccountSettingsLoading() {
  return (
    <div className="max-w-2xl pb-8 space-y-6">
      <Skeleton className="h-4 w-24" />
      <Skeleton className="h-8 w-40 rounded-lg" />

      {Array.from({ length: 2 }).map((_, i) => (
        <div key={i} className="rounded-lg border p-6 space-y-4">
          <div className="space-y-1">
            <div className="flex items-center gap-2">
              <Skeleton className="h-5 w-5 rounded" />
              <Skeleton className="h-5 w-36" />
            </div>
            <Skeleton className="h-4 w-56" />
          </div>
          <Skeleton className="h-10 w-full rounded-md" />
        </div>
      ))}
    </div>
  );
}
