'use client';

import { ReactNode, useState } from 'react';
import { DateRangePicker, type DateRangeValue } from '@potta/components/ui/date-picker';
import { Skeleton } from '@potta/components/ui/loaders';
import { cn } from '@potta/lib/utils';
import { formatAmount, toDateInput } from './format';
import { Panel, StatCard } from './states';
import type { OverviewDateRange } from './useEntitySummary';
import { HintSkeleton, ValueSkeleton } from '@/components/skeletons/blocks';

export type OverviewPreset = 'all' | 'yesterday' | 'today' | 'week' | 'month' | 'custom';

const PRESETS: { id: Exclude<OverviewPreset, 'custom'>; label: string }[] = [
  { id: 'all', label: 'All time' },
  { id: 'yesterday', label: 'Yesterday' },
  { id: 'today', label: 'Today' },
  { id: 'week', label: 'This week' },
  { id: 'month', label: 'This month' },
];

export function computePresetRange(preset: Exclude<OverviewPreset, 'custom'>): OverviewDateRange {
  if (preset === 'all') return {};
  const now = new Date();
  if (preset === 'yesterday') {
    const y = new Date(now.getFullYear(), now.getMonth(), now.getDate() - 1);
    const d = toDateInput(y);
    return { from: d, to: d };
  }
  const start = new Date(now);
  if (preset === 'week') start.setDate(now.getDate() - ((now.getDay() + 6) % 7));
  if (preset === 'month') start.setDate(1);
  return { from: toDateInput(start), to: toDateInput(now) };
}

export function useOverviewPeriod(initial: Exclude<OverviewPreset, 'custom'> = 'all') {
  const [preset, setPreset] = useState<OverviewPreset>(initial);
  const [customRange, setCustomRange] = useState<DateRangeValue>({});
  const range: OverviewDateRange =
    preset === 'custom'
      ? {
          from: customRange.from ? String(customRange.from) : undefined,
          to: customRange.to ? String(customRange.to) : undefined,
        }
      : computePresetRange(preset);

  return {
    preset,
    setPreset,
    customRange,
    setCustomRange,
    range,
  };
}

export interface OverviewStat {
  label: string;
  value: ReactNode;
  hint?: ReactNode;
  tone?: 'default' | 'success' | 'destructive';
}

export const formatXaf = (amount: number | undefined | null) =>
  `XAF ${formatAmount(Number(amount ?? 0))}`;

interface EntityOverviewProps {
  title?: string;
  stats: OverviewStat[];
  isLoading?: boolean;
  /** Optional period filter bar; pass return value of `useOverviewPeriod()`. */
  period?: ReturnType<typeof useOverviewPeriod>;
  /** Highlight banner surface (matches Invoices Overview style). */
  variant?: 'banner' | 'cards';
  columns?: 2 | 3 | 4;
  className?: string;
}

export function EntityOverview({
  title,
  stats,
  isLoading,
  period,
  variant = 'cards',
  columns,
  className,
}: EntityOverviewProps) {
  const colCount = columns ?? (stats.length <= 2 ? 2 : stats.length === 3 ? 3 : 4);
  const gridClass =
    colCount === 2
      ? 'grid-cols-1 sm:grid-cols-2'
      : colCount === 3
        ? 'grid-cols-1 sm:grid-cols-3'
        : 'grid-cols-2 lg:grid-cols-4';

  const periodBar = period ? (
    <div className="flex flex-wrap items-center gap-2">
      {PRESETS.map((p) => {
        const active = period.preset === p.id;
        return (
          <button
            key={p.id}
            type="button"
            onClick={() => period.setPreset(p.id)}
            className={cn(
              'rounded-full border px-3 py-1 text-xs font-medium transition-colors',
              active
                ? 'border-primary bg-primary text-primary-foreground'
                : 'border-black/[0.08] bg-white text-muted-foreground hover:border-primary/40 hover:text-foreground',
            )}
          >
            {p.label}
          </button>
        );
      })}
      <DateRangePicker
        valueType="string"
        placeholder="Custom"
        clearable
        className="w-auto"
        triggerClassName={cn(
          'h-auto w-auto rounded-full border px-3 py-1 text-xs font-medium shadow-none',
          period.preset === 'custom'
            ? 'border-primary bg-primary text-primary-foreground'
            : 'border-black/[0.08] bg-white text-muted-foreground hover:border-primary/40 hover:text-foreground',
        )}
        value={period.preset === 'custom' ? period.customRange : {}}
        onChange={(next) => {
          period.setCustomRange(next);
          if (next.from || next.to) {
            period.setPreset('custom');
          } else {
            period.setPreset('all');
          }
        }}
      />
    </div>
  ) : null;

  return (
    <div
      className={cn(
        'flex flex-col gap-5',
        variant === 'banner' &&
          '-mx-5 -mt-5 min-h-[280px] justify-between bg-[#E6F4FF] px-6 py-10 md:-mx-6 md:-mt-6 md:px-8 md:py-11',
        className,
      )}
    >
      {(title || periodBar) && (
        <div className="flex flex-col gap-4">
          {title && <h2 className="text-lg font-medium text-foreground">{title}</h2>}
          {periodBar}
        </div>
      )}

      {isLoading ? (
        <div className={cn('grid', variant === 'banner' ? 'gap-6 pt-3' : 'gap-3', gridClass)} aria-busy="true">
          {stats.map((stat) =>
            variant === 'banner' ? (
              <div key={stat.label} className="flex flex-col gap-1.5">
                <span className="flex flex-wrap items-center gap-2 text-sm font-medium text-foreground">
                  {stat.label}
                  {stat.hint !== undefined && stat.hint !== null ? <Skeleton className="h-5 w-16 rounded-full" /> : null}
                </span>
                <Skeleton className="h-8 w-36 max-w-full" />
              </div>
            ) : (
              <StatCard key={stat.label} label={stat.label} value={<ValueSkeleton />} hint={stat.hint ? <HintSkeleton /> : undefined} />
            ),
          )}
        </div>
      ) : variant === 'banner' ? (
        <div className={cn('grid gap-6 pt-3', gridClass)}>
          {stats.map((stat) => (
            <div key={stat.label} className="flex flex-col gap-1.5">
              <div className="flex flex-wrap items-center gap-2">
                <span className="text-sm font-medium text-foreground">{stat.label}</span>
                {stat.hint !== undefined && stat.hint !== null && (
                  <span className="rounded-full bg-[#d1fae5] px-2 py-0.5 text-[11px] font-medium text-[#0b5d1e]">
                    {stat.hint}
                  </span>
                )}
              </div>
              <p
                className={cn(
                  'text-2xl font-semibold tabular-nums tracking-tight',
                  stat.tone === 'destructive'
                    ? 'text-destructive'
                    : stat.tone === 'success'
                      ? 'text-primary'
                      : 'text-foreground',
                )}
              >
                {stat.value}
              </p>
            </div>
          ))}
        </div>
      ) : (
        <div className={cn('grid gap-3', gridClass)}>
          {stats.map((stat) => (
            <StatCard
              key={stat.label}
              label={stat.label}
              value={stat.value}
              hint={stat.hint}
              tone={stat.tone}
            />
          ))}
        </div>
      )}
    </div>
  );
}
