import { Skeleton } from "@/components/ui/skeleton";

export default function AppearanceSettingsLoading() {
  return (
    <div className="max-w-2xl pb-8 space-y-6">
      <Skeleton className="h-4 w-24" />
      <Skeleton className="h-8 w-40 rounded-lg" />

      <div className="rounded-lg border p-6 space-y-4">
        <div className="space-y-1">
          <Skeleton className="h-5 w-28" />
          <Skeleton className="h-4 w-48" />
        </div>
        <div className="flex gap-3">
          {Array.from({ length: 3 }).map((_, i) => (
            <Skeleton key={i} className="h-20 w-20 rounded-lg" />
          ))}
        </div>
      </div>

      <div className="rounded-lg border p-6 space-y-4">
        <div className="space-y-1">
          <Skeleton className="h-5 w-28" />
          <Skeleton className="h-4 w-48" />
        </div>
        <div className="flex gap-3">
          {Array.from({ length: 2 }).map((_, i) => (
            <Skeleton key={i} className="h-10 w-24 rounded-lg" />
          ))}
        </div>
      </div>
    </div>
  );
}
