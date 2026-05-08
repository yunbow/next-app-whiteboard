import { Skeleton } from "@/components/ui/skeleton";

export default function LoginHistoryLoading() {
  return (
    <div className="max-w-2xl pb-8 space-y-6">
      <Skeleton className="h-4 w-24" />
      <Skeleton className="h-8 w-40 rounded-lg" />

      <div className="rounded-lg border divide-y">
        {Array.from({ length: 8 }).map((_, i) => (
          <div key={i} className="flex items-center justify-between p-4">
            <div className="space-y-1.5">
              <Skeleton className="h-4 w-32" />
              <Skeleton className="h-3 w-24" />
            </div>
            <Skeleton className="h-5 w-16 rounded-full" />
          </div>
        ))}
      </div>
    </div>
  );
}
