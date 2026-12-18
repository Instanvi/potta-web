'use client';

import { ReactNode } from 'react';
import { cn } from '@potta/lib/utils';

export type BooksBalanceItem = {
  label: string;
  value: ReactNode;
};

/**
 * Cool-grey books totals strip with a darker inset for the hero total/net.
 * Used on aging, GL page totals, and cashbook net summaries.
 */
export const BooksBalanceBar = ({
  items,
  total,
  className,
}: {
  items: BooksBalanceItem[];
  total: BooksBalanceItem;
  className?: string;
}) => (
  <div
    className={cn(
      'flex flex-col gap-3 rounded-[2px] border border-black/[0.08] bg-[#F3F4F6] px-4 py-3 sm:flex-row sm:items-stretch sm:justify-between',
      className,
    )}
  >
    <div
      className={cn(
        'grid flex-1 gap-x-6 gap-y-2 text-sm',
        items.length <= 3
          ? 'grid-cols-2 sm:grid-cols-3'
          : 'grid-cols-2 sm:grid-cols-3 lg:grid-cols-5',
      )}
    >
      {items.map((item) => (
        <div key={item.label} className="flex min-w-0 flex-col">
          <span className="text-muted-foreground">{item.label}</span>
          <span className="font-medium tabular-nums text-foreground">{item.value}</span>
        </div>
      ))}
    </div>
    <div className="flex shrink-0 flex-col justify-center rounded-[2px] border border-black/[0.06] bg-[#E5E7EB] px-4 py-2 sm:min-w-[10rem] sm:border-l sm:border-l-black/[0.08] sm:pl-5">
      <span className="text-xs text-muted-foreground">{total.label}</span>
      <span className="text-base font-semibold tabular-nums tracking-tight text-foreground sm:text-lg">
        {total.value}
      </span>
    </div>
  </div>
);

export default BooksBalanceBar;
