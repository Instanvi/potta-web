import { Skeleton } from '@/components/ui/loaders';
import { ChartSkeleton, HintSkeleton, RowsSkeleton, ValueSkeleton } from '@/components/skeletons/blocks';

/** Matches `StatCard` so the grid doesn't shift when the metric arrives. */
export function KpiWidgetSkeleton() {
  return (
    <div className="dashboard-panel flex h-full min-h-40 flex-col justify-between gap-4 p-4 sm:p-5" role="status" aria-busy="true">
      <Skeleton className="h-4 w-28" />
      <div className="space-y-2">
        <ValueSkeleton />
        <HintSkeleton />
      </div>
      <span className="sr-only">Loading metric…</span>
    </div>
  );
}

export function ListWidgetSkeleton({ rows = 5 }: { rows?: number }) {
  return (
    <div className="dashboard-panel h-full px-6 py-5">
      <Skeleton className="h-4 w-36" />
      <RowsSkeleton rows={rows} sub className="mt-3 px-0" />
    </div>
  );
}

export function ChartWidgetSkeleton() {
  return (
    <div className="dashboard-panel flex h-full min-h-[320px] flex-col px-6 py-5">
      <Skeleton className="h-4 w-32" />
      <Skeleton className="mb-5 mt-3 h-7 w-28" />
      <ChartSkeleton className="h-[200px] sm:h-[200px]" />
    </div>
  );
}
