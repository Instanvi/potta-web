import type { ReactNode } from 'react';
import { cn } from '@/lib/utils';
import { Skeleton, TableSkeleton } from '@/components/ui/loaders';

/**
 * Placeholders for the parts pages are made of. Each has the size and shape of the real thing, so
 * nothing moves when the data arrives. Titles we already know are shown; only the values are grey.
 */

const range = (count: number) => Array.from({ length: count }, (_, i) => i);
/** Uneven widths, so rows read as text. */
const pick = (widths: string[], i: number) => widths[i % widths.length];

const Hidden = ({ children }: { children: ReactNode }) => <span className="sr-only">{children}</span>;

/* ---------- Figures ---------- */

/** The figure of a stat card. Pass it as `value` so the label stays readable. */
export const ValueSkeleton = ({ className }: { className?: string }) => (
  <Skeleton className={cn('h-6 w-24 max-w-full sm:h-8 sm:w-32', className)} />
);

export const HintSkeleton = ({ className }: { className?: string }) => <Skeleton className={cn('h-3 w-28 max-w-full', className)} />;

/** Small figure inside a line of text or a totals strip. */
export const InlineValueSkeleton = ({ className }: { className?: string }) => (
  <Skeleton className={cn('my-0.5 h-4 w-20', className)} />
);

/* ---------- Charts ---------- */

const BARS = [38, 62, 45, 80, 56, 92, 70, 48, 84, 60, 74, 52];
const LINES = ['M0 30 C10 26 16 12 26 16 S42 30 52 22 S70 6 80 10 S94 18 100 12', 'M0 36 C12 34 20 26 32 28 S54 36 64 30 S86 22 100 26'];

/** Axis labels, grid lines, then bars or lines. */
export function ChartSkeleton({
  kind = 'bars',
  bars = 12,
  lines = 2,
  legend = 0,
  className,
}: {
  kind?: 'bars' | 'lines';
  bars?: number;
  lines?: 1 | 2;
  legend?: number;
  className?: string;
}) {
  return (
    <div role="status" aria-busy="true">
      {legend > 0 ? (
        <div className="mb-3 flex gap-4">
          {range(legend).map((i) => (
            <span key={i} className="flex items-center gap-1.5">
              <Skeleton className="h-0.5 w-4 rounded-full" />
              <Skeleton className="h-3 w-14" />
            </span>
          ))}
        </div>
      ) : null}
      <div className={cn('flex h-[220px] gap-3 sm:h-[260px]', className)}>
        <div className="flex w-12 shrink-0 flex-col items-end justify-between pb-6">
          {range(5).map((i) => (
            <Skeleton key={i} className={cn('h-2.5', pick(['w-10', 'w-9', 'w-11', 'w-8', 'w-4'], i))} />
          ))}
        </div>
        <div className="flex min-w-0 flex-1 flex-col">
          <div className="relative min-h-0 flex-1">
            <div className="absolute inset-0 flex flex-col justify-between">
              {range(5).map((i) => (
                <span key={i} className="block h-px bg-black/[0.06]" />
              ))}
            </div>
            {kind === 'bars' ? (
              <div className="absolute inset-0 flex items-end justify-around gap-[4%] px-[2%]">
                {range(bars).map((i) => (
                  <Skeleton key={i} className="max-w-9 flex-1 rounded-b-none" style={{ height: `${BARS[i % BARS.length]}%` }} />
                ))}
              </div>
            ) : (
              <svg viewBox="0 0 100 40" preserveAspectRatio="none" className="absolute inset-0 h-full w-full animate-pulse" aria-hidden>
                {LINES.slice(0, lines).map((d, i) => (
                  <path key={d} d={d} fill="none" stroke="currentColor" strokeWidth={3} vectorEffect="non-scaling-stroke" className={i ? 'text-black/[0.06]' : 'text-black/[0.12]'} />
                ))}
              </svg>
            )}
          </div>
          <div className="flex h-6 items-end justify-around">
            {range(6).map((i) => (
              <Skeleton key={i} className={cn('h-2.5 w-9', i > 3 && 'max-sm:hidden')} />
            ))}
          </div>
        </div>
      </div>
      <Hidden>Loading chart…</Hidden>
    </div>
  );
}

/** Ring with its list of parts. */
export const DonutSkeleton = ({ rows = 5 }: { rows?: number }) => (
  <div role="status" aria-busy="true" className="grid items-center gap-4 p-4 sm:grid-cols-[180px_1fr]">
    <div className="flex h-[180px] items-center justify-center">
      <span className="block size-40 animate-pulse rounded-full border-[32px] border-black/[0.07]" />
    </div>
    <ul className="divide-y divide-black/[0.06]">
      {range(rows).map((i) => (
        <li key={i} className="flex items-center justify-between gap-3 py-3">
          <span className="flex flex-1 items-center gap-2">
            <Skeleton className="size-2.5 rounded-full" />
            <Skeleton className={cn('h-3.5', pick(['w-1/2', 'w-2/3', 'w-1/3', 'w-3/5', 'w-2/5'], i))} />
          </span>
          <Skeleton className="h-3.5 w-20" />
        </li>
      ))}
    </ul>
    <Hidden>Loading chart…</Hidden>
  </div>
);

/* ---------- Lists ---------- */

/** Rows of a side panel: a name, sometimes a second line and a badge, and a figure. */
export const RowsSkeleton = ({ rows = 5, sub, badge, className }: { rows?: number; sub?: boolean; badge?: boolean; className?: string }) => (
  <ul role="status" aria-busy="true" className={cn('divide-y divide-black/[0.06] px-4', className)}>
    {range(rows).map((i) => (
      <li key={i} className="flex items-center justify-between gap-4 py-3">
        <span className="min-w-0 flex-1 space-y-2">
          <Skeleton className={cn('h-3.5', pick(['w-1/2', 'w-2/5', 'w-3/5', 'w-1/3'], i))} />
          {sub ? <Skeleton className={cn('h-3', pick(['w-1/4', 'w-1/3'], i))} /> : null}
        </span>
        {badge ? <Skeleton className="h-6 w-20 rounded-full" /> : null}
        <Skeleton className="h-3.5 w-20" />
      </li>
    ))}
    <li className="sr-only">Loading…</li>
  </ul>
);

/** Ranking rows: a name, a bar for its share, a note. */
export const RankRowsSkeleton = ({ rows = 5 }: { rows?: number }) => (
  <ul role="status" aria-busy="true" className="divide-y divide-black/[0.06]">
    {range(rows).map((i) => (
      <li key={i} className="px-4 py-3">
        <span className="flex items-center justify-between gap-3">
          <Skeleton className={cn('h-3.5', pick(['w-2/5', 'w-1/2', 'w-1/3'], i))} />
          <Skeleton className="h-3.5 w-24" />
        </span>
        <span className="mt-2 block h-1 rounded-full bg-black/[0.04]">
          <Skeleton className="h-1 rounded-full" style={{ width: `${90 - i * 16}%` }} />
        </span>
        <Skeleton className="mt-2 h-3 w-1/3" />
      </li>
    ))}
    <li className="sr-only">Loading…</li>
  </ul>
);

/** The narrow list of invoices or bills beside an open one. */
export const DocumentCardsSkeleton = ({ rows = 9 }: { rows?: number }) => (
  <div role="status" aria-busy="true">
    {range(rows).map((i) => (
      <div key={i} className="space-y-2.5 border-b border-black/[0.06] px-3 py-3">
        <span className="flex items-center justify-between gap-3">
          <Skeleton className={cn('h-4', pick(['w-1/2', 'w-2/5', 'w-3/5'], i))} />
          <Skeleton className="h-4 w-16" />
        </span>
        <span className="flex items-center justify-between gap-3">
          <Skeleton className="h-3 w-24" />
          <Skeleton className="h-5 w-16 rounded-full" />
        </span>
        <Skeleton className="h-2.5 w-20" />
      </div>
    ))}
    <Hidden>Loading…</Hidden>
  </div>
);

/* ---------- Details ---------- */

/** Label above value, in columns. */
export const FieldsSkeleton = ({ fields = 6, columns = 2, className }: { fields?: number; columns?: 1 | 2 | 3; className?: string }) => (
  <div
    role="status"
    aria-busy="true"
    className={cn('grid gap-x-4 gap-y-5', columns === 2 && 'sm:grid-cols-2', columns === 3 && 'sm:grid-cols-3', className)}
  >
    {range(fields).map((i) => (
      <div key={i} className="space-y-2">
        <Skeleton className={cn('h-3', pick(['w-20', 'w-24', 'w-16'], i))} />
        <Skeleton className={cn('h-4', pick(['w-2/3', 'w-1/2', 'w-3/4', 'w-2/5'], i))} />
      </div>
    ))}
    <Hidden>Loading…</Hidden>
  </div>
);

/** Label on the left, value on the right. */
export const PairsSkeleton = ({ rows = 6, className }: { rows?: number; className?: string }) => (
  <div role="status" aria-busy="true" className={cn('divide-y divide-black/[0.06]', className)}>
    {range(rows).map((i) => (
      <div key={i} className="flex items-center justify-between gap-6 py-3">
        <Skeleton className={cn('h-3.5', pick(['w-20', 'w-24', 'w-16'], i))} />
        <Skeleton className={cn('h-3.5', pick(['w-32', 'w-24', 'w-40', 'w-20'], i))} />
      </div>
    ))}
    <Hidden>Loading…</Hidden>
  </div>
);

/** Item, quantity, price and total, then the totals below. */
export const LinesSkeleton = ({ rows = 3 }: { rows?: number }) => (
  <div>
    <div className="border border-[#EEEEEE]">
      <div className="flex gap-4 bg-table-head px-3 py-2.5">
        <Skeleton className="h-3 w-20" />
        <span className="flex-1" />
        <Skeleton className="h-3 w-8" />
        <Skeleton className="h-3 w-14" />
        <Skeleton className="h-3 w-14" />
      </div>
      {range(rows).map((i) => (
        <div key={i} className="flex items-center gap-4 border-t border-[#EEEEEE] px-3 py-3">
          <Skeleton className={cn('h-3.5', pick(['w-2/5', 'w-1/2', 'w-1/3'], i))} />
          <span className="flex-1" />
          <Skeleton className="h-3.5 w-6" />
          <Skeleton className="h-3.5 w-14" />
          <Skeleton className="h-3.5 w-16" />
        </div>
      ))}
    </div>
    <div className="ml-auto mt-4 w-56 max-w-full space-y-3">
      {range(2).map((i) => (
        <div key={i} className="flex justify-between">
          <Skeleton className="h-3.5 w-16" />
          <Skeleton className="h-3.5 w-20" />
        </div>
      ))}
      <div className="flex justify-between border-t border-black/[0.08] pt-3">
        <Skeleton className="h-4 w-12" />
        <Skeleton className="h-4 w-24" />
      </div>
    </div>
  </div>
);

/** An open invoice, bill or order: number and status, buttons, fields, party, lines and history. */
export const DocumentDetailSkeleton = ({ actions = 3, fields = 6 }: { actions?: number; fields?: number }) => (
  <div role="status" aria-busy="true" className="flex h-full min-h-0 flex-col">
    <div className="space-y-3 border-b border-black/[0.06] px-4 py-3">
      <Skeleton className="h-5 w-44" />
      <span className="flex items-center gap-2">
        <Skeleton className="h-5 w-20 rounded-full" />
        <Skeleton className="h-3.5 w-32" />
      </span>
      <span className="flex flex-wrap gap-2 pt-1">
        {range(actions).map((i) => (
          <Skeleton key={i} className={cn('h-9', pick(['w-24', 'w-20', 'w-32'], i))} />
        ))}
      </span>
    </div>
    <div className="flex-1 space-y-7 overflow-hidden p-4">
      <FieldsSkeleton fields={fields} />
      <div className="space-y-4">
        <Skeleton className="h-3 w-20" />
        <FieldsSkeleton fields={3} columns={3} />
      </div>
      <div className="space-y-3">
        <Skeleton className="h-3 w-20" />
        <LinesSkeleton />
      </div>
      <TimelineSkeleton />
    </div>
    <Hidden>Loading document…</Hidden>
  </div>
);

/** Dots on a line with what happened and when. */
export const TimelineSkeleton = ({ rows = 3 }: { rows?: number }) => (
  <ul role="status" aria-busy="true" className="ml-1 border-l border-black/[0.08]">
    {range(rows).map((i) => (
      <li key={i} className="relative space-y-2 pb-5 pl-4 last:pb-0">
        <span className="absolute -left-[5px] top-0.5 block size-2.5 animate-pulse rounded-full bg-[#e5e7eb]" />
        <Skeleton className={cn('h-3.5', pick(['w-1/3', 'w-2/5', 'w-1/4'], i))} />
        <Skeleton className="h-3 w-1/4" />
      </li>
    ))}
    <li className="sr-only">Loading history…</li>
  </ul>
);

/** A printed page: letterhead, parties, lines, total and notes. */
export const PaperSkeleton = ({ className }: { className?: string }) => (
  <div role="status" aria-busy="true" className={cn('h-full overflow-hidden bg-[#F2F2F2] p-4 sm:p-6', className)}>
    <div className="mx-auto flex aspect-[1/1.414] w-full max-w-[640px] flex-col gap-[4%] bg-white p-[7%] shadow-sm">
      <div className="flex items-start justify-between border-b border-black/[0.06] pb-[4%]">
        <div className="space-y-2">
          <Skeleton className="size-10" />
          <Skeleton className="h-3.5 w-28" />
          <Skeleton className="h-2.5 w-24" />
          <Skeleton className="h-2.5 w-20" />
        </div>
        <div className="flex flex-col items-end space-y-2">
          <Skeleton className="h-6 w-28" />
          <Skeleton className="h-2.5 w-20" />
          <Skeleton className="h-2.5 w-24" />
        </div>
      </div>
      <div className="grid grid-cols-2 gap-6">
        {range(2).map((i) => (
          <div key={i} className="space-y-2">
            <Skeleton className="h-2 w-10" />
            <Skeleton className="h-3 w-24" />
            <Skeleton className="h-2.5 w-28 max-w-full" />
            <Skeleton className="h-2.5 w-20" />
          </div>
        ))}
      </div>
      <LinesSkeleton rows={4} />
      <div className="mt-auto space-y-2">
        <Skeleton className="h-2 w-16" />
        <Skeleton className="h-2.5 w-2/3" />
        <Skeleton className="h-2.5 w-1/2" />
      </div>
    </div>
    <Hidden>Loading preview…</Hidden>
  </div>
);

/** Profit and loss or balance sheet: groups of accounts with a total each, then the result. */
export const StatementSkeleton = ({ sections, result }: { sections: string[]; result: string }) => (
  <div role="status" aria-busy="true">
    {sections.map((title, s) => (
      <div key={title}>
        <p className="border-b border-black/[0.06] px-4 py-3 text-sm font-medium">{title}</p>
        {range(4 - (s % 2)).map((i) => (
          <div key={i} className="flex justify-between gap-6 border-b border-black/[0.04] py-3 pl-8 pr-4">
            <Skeleton className={cn('h-3.5', pick(['w-2/5', 'w-1/3', 'w-1/2'], i + s))} />
            <Skeleton className={cn('h-3.5', pick(['w-24', 'w-20', 'w-28'], i + s))} />
          </div>
        ))}
        <div className="flex justify-between gap-6 border-b border-black/10 bg-black/[0.02] px-4 py-3">
          <Skeleton className="h-3.5 w-28" />
          <Skeleton className="h-3.5 w-28" />
        </div>
      </div>
    ))}
    <div className="flex items-center justify-between gap-6 bg-brand-subtle px-4 py-3.5 text-sm font-medium">
      <span>{result}</span>
      <Skeleton className="h-4 w-32" />
    </div>
  </div>
);

/* ---------- Till and stock ---------- */

/** Product tiles: picture, name, stock, price. Same size as the tiles in the till. */
export const ProductTilesSkeleton = ({ tiles = 12 }: { tiles?: number }) => (
  <div role="status" aria-busy="true" className="flex flex-wrap gap-[5px]">
    {range(tiles).map((i) => (
      <div key={i} className="flex h-[260px] w-[calc(50%-3px)] flex-col items-center border-2 border-[#E0E0E0] bg-white px-2 sm:w-[200px]">
        <Skeleton className="mt-3 h-[134px] w-[134px] max-w-full" />
        <Skeleton className={cn('mt-3 h-3.5', pick(['w-3/4', 'w-1/2', 'w-2/3'], i))} />
        <Skeleton className="mt-2 h-2.5 w-14" />
        <Skeleton className="mb-3.5 mt-auto h-4 w-20" />
      </div>
    ))}
    <Hidden>Loading products…</Hidden>
  </div>
);

export const ChipsSkeleton = ({ chips = 6 }: { chips?: number }) => (
  <>
    {range(chips).map((i) => (
      <Skeleton key={i} className={cn('mx-[3px] h-[26px] shrink-0 rounded-[15px]', pick(['w-24', 'w-20', 'w-28'], i))} />
    ))}
  </>
);

/** Small product cards to choose from. */
export const ProductCardsSkeleton = ({ cards = 6 }: { cards?: number }) => (
  <div role="status" aria-busy="true" className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
    {range(cards).map((i) => (
      <div key={i} className="flex gap-3 border border-black/[0.08] p-4">
        <Skeleton className="size-12 shrink-0" />
        <span className="flex-1 space-y-2">
          <Skeleton className="h-4 w-3/4" />
          <Skeleton className="h-3 w-1/2" />
          <Skeleton className="h-3 w-1/3" />
        </span>
      </div>
    ))}
    <Hidden>Loading products…</Hidden>
  </div>
);

/** Chart of accounts: how deep each row sits in the tree. */
const TREE = [0, 1, 2, 2, 1, 2, 2, 2, 0, 1, 2, 0, 1, 2, 2];

/** Rows for the accounts table; it has its own header and column widths. */
export const AccountRowsSkeleton = () => (
  <>
    {TREE.map((depth, i) => (
      <tr key={i} aria-hidden className="h-12 border-b border-[#EEEEEE]">
        <td className="px-4">
          <span className="flex items-center gap-2" style={{ paddingLeft: depth * 24 }}>
            <Skeleton className={cn('size-4 shrink-0', depth === 2 && 'invisible')} />
            <Skeleton className="h-3.5 w-10 shrink-0" />
            <Skeleton className={cn('h-3.5', pick(['w-1/2', 'w-2/5', 'w-1/3'], i))} />
          </span>
        </td>
        <td className="px-4">
          <Skeleton className="h-5 w-20 rounded-full" />
        </td>
        <td className="px-4">
          <Skeleton className={cn('h-3.5', pick(['w-20', 'w-16', 'w-24'], i))} />
        </td>
        <td className="px-4">
          <Skeleton className={cn('h-3.5', pick(['w-24', 'w-20', 'w-28'], i))} />
        </td>
        <td className="px-4">
          <Skeleton className="mx-auto size-4" />
        </td>
      </tr>
    ))}
  </>
);

/* ---------- The app itself ---------- */

/** The menu's column of icons, before we know which ones this person may open. */
export const RailSkeleton = () => (
  <div className="flex h-dvh w-14 flex-col items-center gap-3 border-r border-[color:var(--line)] bg-white py-4">
    <Skeleton className="mb-3 size-7 rounded-md" />
    {range(8).map((i) => (
      <Skeleton key={i} className="size-6 rounded-md" />
    ))}
    <Skeleton className="mt-auto size-9 rounded-full" />
  </div>
);

/**
 * Menu and page outline, for addresses the server cannot draw in advance (one report, one dashboard).
 * It sits outside every page, so it must not read the address or any data.
 */
export const AppSkeleton = () => (
  <div role="status" aria-busy="true" className="flex h-dvh overflow-hidden bg-white">
    <div className="hidden md:block">
      <RailSkeleton />
    </div>
    <div className="min-w-0 flex-1">
      <div className="flex h-14 items-center gap-3 border-b border-[color:var(--line)] px-3 md:hidden">
        <Skeleton className="size-6" />
        <Skeleton className="h-4 w-32" />
      </div>
      <div className="flex flex-col gap-5 p-5 md:p-6">
        <div className="flex justify-between gap-4">
          <Skeleton className="h-9 w-64" />
          <Skeleton className="h-9 w-28 bg-primary/25" />
        </div>
        <TableSkeleton rows={12} kinds={['code', 'name', 'date', 'money', 'money']} />
      </div>
    </div>
    <Hidden>Loading Potta…</Hidden>
  </div>
);
