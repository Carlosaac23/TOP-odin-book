import { Skeleton } from "@/components/ui/skeleton";

export function EntrySkeleton() {
  return (
    <div className="border-t py-8" aria-hidden="true">
      <Skeleton className="mb-6 h-4 w-40 max-w-full" />
      <Skeleton className="mb-6 h-9 w-4/5" />
      <div className="space-y-3">
        <Skeleton className="h-4 w-full" />
        <Skeleton className="h-4 w-full" />
        <Skeleton className="h-4 w-3/4" />
        <Skeleton className="h-4 w-1/2" />
      </div>
    </div>
  );
}
