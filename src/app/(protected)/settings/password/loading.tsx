import { Skeleton } from "@/components/ui/skeleton";

export default function PasswordSettingsLoading() {
  return (
    <div className="max-w-2xl pb-8 space-y-6">
      <Skeleton className="h-4 w-24" />
      <Skeleton className="h-8 w-40 rounded-lg" />

      <div className="rounded-lg border p-6 space-y-4">
        {Array.from({ length: 3 }).map((_, i) => (
          <div key={i} className="space-y-2">
            <Skeleton className="h-4 w-32" />
            <Skeleton className="h-10 w-full rounded-md" />
          </div>
        ))}
        <Skeleton className="h-10 w-28 rounded-lg" />
      </div>
    </div>
  );
}
