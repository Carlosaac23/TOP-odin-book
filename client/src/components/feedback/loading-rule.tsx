import { EntrySkeleton } from "@/components/entries/entry-skeleton";
import { PageFrame } from "@/components/layout/page-frame";
import { Masthead } from "@/components/layout/masthead";
import { Skeleton } from "@/components/ui/skeleton";

export function LoadingRule() {
  return (
    <PageFrame>
      <Masthead />
      <div className="book-grid gap-y-10 pt-8 md:pt-10">
        <div className="book-index pr-5" aria-hidden="true">
          <Skeleton className="mb-8 h-4 w-28" />
          <Skeleton className="h-44 w-full" />
        </div>
        <main id="main-content" tabIndex={-1} className="book-entries" aria-busy="true">
          <h1 className="eyebrow mb-3" role="status">
            Opening the daily page…
          </h1>
          <Skeleton className="mb-4 h-12 w-3/4" />
          <Skeleton className="mb-8 h-5 w-full" />
          <Skeleton className="mb-8 h-96 w-full" />
          <EntrySkeleton />
          <EntrySkeleton />
        </main>
        <div className="book-community" aria-hidden="true">
          <Skeleton className="mb-8 h-4 w-32" />
          <Skeleton className="h-72 w-full" />
        </div>
      </div>
    </PageFrame>
  );
}
