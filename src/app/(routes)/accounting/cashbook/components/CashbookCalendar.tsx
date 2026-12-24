'use client';

import { useMemo } from 'react';
import { CaretLeft, CaretRight, Plus } from '@phosphor-icons/react';
import { Button } from '@/components/shadcn/button';
import { Skeleton } from '@/components/ui/loaders';
import { formatCompact } from '../../../account_payables/utils/format';
import { formatAmount, toDateInput, today } from '../../../_shared/format';
import { cn } from '@/lib/utils';
import type { CashbookDay } from '../utils/types';

const WEEKDAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];

/** "2026-12" → first and last day of that month. */
export const monthRange = (month: string) => {
  const [year, m] = month.split('-').map(Number);
  return { from: `${month}-01`, to: toDateInput(new Date(year, m, 0)) };
};
export const shiftMonth = (month: string, by: number) => {
  const [year, m] = month.split('-').map(Number);
  return toDateInput(new Date(year, m - 1 + by, 1)).slice(0, 7);
};

/** The weeks of a month, Monday first. Days of the months around it are null. */
const weeksOf = (month: string): Array<Array<string | null>> => {
  const { to } = monthRange(month);
  const [year, m] = month.split('-').map(Number);
  const before = (new Date(year, m - 1, 1).getDay() + 6) % 7;
  const cells: Array<string | null> = [
    ...Array<null>(before).fill(null),
    ...Array.from({ length: Number(to.slice(8)) }, (_, i) => `${month}-${String(i + 1).padStart(2, '0')}`),
  ];
  while (cells.length % 7) cells.push(null);
  return Array.from({ length: cells.length / 7 }, (_, i) => cells.slice(i * 7, i * 7 + 7));
};

const longDay = (date: string) =>
  new Date(`${date}T00:00:00`).toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'long' });

/** A month of the cashbook: money in and out on every day. Choosing a day shows its entries. */
export function CashbookCalendar({
  month,
  onMonth,
  days,
  isLoading,
  selected,
  onSelect,
  onAdd,
}: {
  month: string;
  onMonth: (month: string) => void;
  /** One currency. Days without entries are left out. */
  days: CashbookDay[];
  isLoading?: boolean;
  selected: string | null;
  onSelect: (date: string | null) => void;
  /** Leave out when the user may not add entries. */
  onAdd?: (date: string) => void;
}) {
  const byDate = useMemo(() => new Map(days.map((d) => [d.date, d])), [days]);
  const weeks = useMemo(() => weeksOf(month), [month]);
  const now = today();
  const title = new Date(`${month}-01T00:00:00`).toLocaleDateString('en-GB', { month: 'long', year: 'numeric' });

  return (
    <section aria-label={`Cashbook calendar, ${title}`} aria-busy={isLoading} className="overflow-hidden rounded-[2px] border border-[#EEEEEE] bg-white">
      <div className="flex items-center justify-between gap-3 px-3 py-2.5 sm:px-4">
        <h2 aria-live="polite" className="text-base font-medium">
          {title}
        </h2>
        <div className="flex items-center gap-1">
          {month !== now.slice(0, 7) ? (
            <Button type="button" variant="outline" size="sm" className="mr-1" onClick={() => onMonth(now.slice(0, 7))}>
              This month
            </Button>
          ) : null}
          <Button type="button" variant="ghost" size="icon" className="size-9" aria-label="Month before" onClick={() => onMonth(shiftMonth(month, -1))}>
            <CaretLeft size={18} />
          </Button>
          <Button type="button" variant="ghost" size="icon" className="size-9" aria-label="Next month" onClick={() => onMonth(shiftMonth(month, 1))}>
            <CaretRight size={18} />
          </Button>
        </div>
      </div>

      <div className="grid grid-cols-7 bg-table-head lg:grid-cols-[repeat(7,minmax(0,1fr))_8.5rem]">
        {WEEKDAYS.map((day) => (
          <span key={day} className="px-1 py-2.5 text-center text-xs text-muted-foreground sm:px-2.5 sm:text-left">
            {day}
          </span>
        ))}
        <span className="hidden border-l border-black/[0.06] px-3 py-2.5 text-right text-xs text-muted-foreground lg:block">Week</span>
      </div>

      {weeks.map((week, w) => {
        const inWeek = week.flatMap((date) => (date && byDate.get(date)) || []);
        const net = inWeek.reduce((sum, d) => sum + d.moneyIn - d.moneyOut, 0);
        return (
          <div key={w} className="grid grid-cols-7 border-t border-[#EEEEEE] lg:grid-cols-[repeat(7,minmax(0,1fr))_8.5rem]">
            {week.map((date, d) => {
              if (!date) return <span key={d} className="min-h-14 border-r border-[#EEEEEE] bg-black/[0.02] last:border-r-0 sm:min-h-24 lg:[&:nth-child(7)]:border-r-0" />;
              const entry = byDate.get(date);
              const on = selected === date;
              const label = entry
                ? `${longDay(date)}: in ${formatAmount(entry.moneyIn)}, out ${formatAmount(entry.moneyOut)}, ${entry.count} ${entry.count === 1 ? 'entry' : 'entries'}`
                : `${longDay(date)}: no entries`;
              return (
                <div key={date} className="group relative min-w-0 border-r border-[#EEEEEE] last:border-r-0 lg:[&:nth-child(7)]:border-r-0">
                  <button
                    type="button"
                    aria-label={label}
                    aria-pressed={on}
                    onClick={() => onSelect(on ? null : date)}
                    className={cn(
                      'flex h-full min-h-14 w-full flex-col items-center gap-1 p-1 text-left transition-colors sm:min-h-24 sm:items-stretch sm:p-2',
                      on ? 'bg-brand-subtle ring-2 ring-inset ring-primary' : 'hover:bg-black/[0.02]',
                    )}
                  >
                    <span
                      className={cn(
                        'flex size-6 items-center justify-center rounded-full text-xs tabular-nums',
                        date === now ? 'bg-primary font-medium text-white' : date > now ? 'text-black/35' : 'text-foreground',
                      )}
                    >
                      {Number(date.slice(8))}
                    </span>
                    {isLoading ? (
                      (d + w) % 3 ? <Skeleton className="mt-1 h-3 w-8 sm:w-16" /> : null
                    ) : entry ? (
                      <>
                        {/* On a phone there is only room for a dot; the day below has the amounts. */}
                        <span className="flex gap-1 sm:hidden">
                          {entry.moneyIn > 0 ? <span className="size-1.5 rounded-full bg-success" /> : null}
                          {entry.moneyOut > 0 ? <span className="size-1.5 rounded-full bg-destructive" /> : null}
                        </span>
                        <span className="mt-auto hidden min-w-0 space-y-0.5 text-xs font-medium tabular-nums sm:block">
                          {entry.moneyIn > 0 ? (
                            <span className="block truncate text-success" title={formatAmount(entry.moneyIn)}>
                              +{formatCompact(entry.moneyIn)}
                            </span>
                          ) : null}
                          {entry.moneyOut > 0 ? (
                            <span className="block truncate text-destructive" title={formatAmount(entry.moneyOut)}>
                              −{formatCompact(entry.moneyOut)}
                            </span>
                          ) : null}
                        </span>
                      </>
                    ) : null}
                  </button>
                  {onAdd && date <= now ? (
                    <button
                      type="button"
                      aria-label={`New entry on ${longDay(date)}`}
                      onClick={() => onAdd(date)}
                      className="absolute right-1.5 top-1.5 hidden size-6 items-center justify-center rounded-[2px] bg-primary text-white opacity-0 transition-opacity focus-visible:opacity-100 group-hover:opacity-100 sm:flex"
                    >
                      <Plus size={13} weight="bold" />
                    </button>
                  ) : null}
                </div>
              );
            })}
            <div className="hidden flex-col justify-end border-l border-black/[0.06] bg-black/[0.015] px-3 py-2 text-right lg:flex">
              {isLoading ? (
                <Skeleton className="ml-auto h-3.5 w-16" />
              ) : inWeek.length ? (
                <span className={cn('text-sm font-medium tabular-nums', net < 0 ? 'text-destructive' : 'text-success')}>
                  {net < 0 ? '−' : '+'}
                  {formatAmount(Math.abs(net))}
                </span>
              ) : (
                <span className="text-sm text-black/25">—</span>
              )}
            </div>
          </div>
        );
      })}

      <p className="flex flex-wrap items-center gap-x-4 gap-y-1 border-t border-[#EEEEEE] px-3 py-2 text-xs text-muted-foreground sm:px-4">
        <span className="flex items-center gap-1.5">
          <span className="size-2 rounded-full bg-success" /> Money in
        </span>
        <span className="flex items-center gap-1.5">
          <span className="size-2 rounded-full bg-destructive" /> Money out
        </span>
        <span>Choose a day to see its entries.</span>
      </p>
    </section>
  );
}
