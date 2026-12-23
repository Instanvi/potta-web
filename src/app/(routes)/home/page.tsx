'use client';

import { useMemo, useState } from 'react';
import Link from 'next/link';
import { keepPreviousData, useQuery } from '@tanstack/react-query';
import { Bar, BarChart, CartesianGrid, Cell, Pie, PieChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import axios from 'config/axios.config';
import { useCan } from '@/components/auth/can';
import { LocationScopeSelect } from '@/components/shared/LocationScopeSelect';
import type { ReportScopeMode } from '@/lib/reports-catalog';
import { OverviewLoading, OverviewTab } from './_components/OverviewTab';
import RootLayout from '../layout';
import { ErrorState, PageContainer, Panel, StatCard, Tabs } from '../_shared/states';
import { formatAmount, toDateInput } from '../_shared/format';
import { DateRangePicker, type DateRangeValue } from '@potta/components/ui/date-picker';
import { cn } from '@potta/lib/utils';
import { ChartSkeleton, DonutSkeleton, HintSkeleton, InlineValueSkeleton, RowsSkeleton, ValueSkeleton } from '@/components/skeletons/blocks';

type Bucket = { amount: number; count: number };
type Upcoming = { overdue: Bucket; due7: Bucket; dueLater: Bucket; total: Bucket };
type Ranked = { label: string; amount: number }[];

type HomeData = {
  period: { from: string; to: string };
  collections: { total: number; count: number; upcoming: Upcoming; byMethod: Ranked; topIncome: Ranked };
  expense: { total: number; count: number; upcoming: Upcoming; byCategory: Ranked; byVendor: Ranked };
  series: { date: string; moneyIn: number; moneyOut: number }[];
};

type Side = 'collections' | 'expense';
type View = 'overview' | Side;
type Preset = 'today' | 'week' | 'month' | 'year' | 'custom';

const PRESETS: { id: Exclude<Preset, 'custom'>; label: string }[] = [
  { id: 'today', label: 'Today' },
  { id: 'week', label: 'This week' },
  { id: 'month', label: 'This month' },
  { id: 'year', label: 'This year' },
];

const PIE_COLORS = ['#0b5d1e', '#a3e635', '#38bdf8', '#fbbf24', '#f87171', '#a78bfa'];

function presetRange(preset: Exclude<Preset, 'custom'>) {
  const now = new Date();
  const start = new Date(now);
  if (preset === 'week') start.setDate(now.getDate() - ((now.getDay() + 6) % 7));
  if (preset === 'month') start.setDate(1);
  if (preset === 'year') start.setMonth(0, 1);
  return { from: toDateInput(start), to: toDateInput(now) };
}

const xaf = (n: number) => `XAF ${formatAmount(n)}`;

const UpcomingPanel = ({ title, data, noun, href }: { title: string; data: Upcoming; noun: string; href: string }) => {
  const cols: { label: string; bucket: Bucket }[] = [
    { label: 'Overdue', bucket: data.overdue },
    { label: 'Due in 7 days', bucket: data.due7 },
    { label: 'Due in 7+ days', bucket: data.dueLater },
    { label: 'Total owed', bucket: data.total },
  ];
  return (
    <Panel className="flex h-full flex-col p-0">
      <p className="border-b border-black/[0.06] bg-brand-subtle/50 px-4 py-3 text-sm font-medium">{title}</p>
      <div className="grid flex-1 grid-cols-2 divide-black/[0.06] sm:grid-cols-4 sm:divide-x">
        {cols.map(({ label, bucket }) => (
          <div key={label} className="flex flex-col items-center justify-center gap-1 px-3 py-4 text-center">
            <span className="text-xs text-muted-foreground">{label}</span>
            <span
              className={cn(
                'text-base font-medium tabular-nums',
                label === 'Overdue' && bucket.amount > 0 ? 'text-destructive' : 'text-primary',
              )}
            >
              {xaf(bucket.amount)}
            </span>
            <Link href={href} className="text-[11px] text-muted-foreground underline-offset-2 hover:text-primary hover:underline">
              {bucket.count} {noun}
              {bucket.count === 1 ? '' : 's'}
            </Link>
          </div>
        ))}
      </div>
    </Panel>
  );
};

const RankedList = ({ title, rows, empty }: { title: string; rows: Ranked; empty: string }) => (
  <Panel className="p-0">
    <p className="border-b border-black/[0.06] bg-brand-subtle/50 px-4 py-3 text-sm font-medium">{title}</p>
    {rows.length ? (
      <ul className="divide-y divide-black/[0.06] px-4">
        {rows.map((r) => (
          <li key={r.label} className="flex items-center justify-between gap-3 py-3 text-sm">
            <span className="truncate">{r.label}</span>
            <span className="shrink-0 font-medium tabular-nums">{xaf(r.amount)}</span>
          </li>
        ))}
      </ul>
    ) : (
      <p className="px-4 py-10 text-center text-sm text-muted-foreground">{empty}</p>
    )}
  </Panel>
);

const DonutList = ({ title, rows, empty }: { title: string; rows: Ranked; empty: string }) => {
  const total = rows.reduce((s, r) => s + r.amount, 0);
  return (
    <Panel className="p-0">
      <p className="border-b border-black/[0.06] bg-brand-subtle/50 px-4 py-3 text-sm font-medium">{title}</p>
      {rows.length ? (
        <div className="grid items-center gap-4 p-4 sm:grid-cols-[180px_1fr]">
          <div className="h-[180px]">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie data={rows} dataKey="amount" nameKey="label" innerRadius={48} outerRadius={80} paddingAngle={1}>
                  {rows.map((r, i) => (
                    <Cell key={r.label} fill={PIE_COLORS[i % PIE_COLORS.length]} />
                  ))}
                </Pie>
                <Tooltip formatter={(v: number) => xaf(v)} />
              </PieChart>
            </ResponsiveContainer>
          </div>
          <ul className="divide-y divide-black/[0.06]">
            {rows.map((r, i) => (
              <li key={r.label} className="flex items-center justify-between gap-3 py-2.5 text-sm">
                <span className="flex min-w-0 items-center gap-2">
                  <span className="size-2.5 shrink-0 rounded-full" style={{ background: PIE_COLORS[i % PIE_COLORS.length] }} />
                  <span className="truncate">{r.label}</span>
                </span>
                <span className="shrink-0 tabular-nums">
                  {xaf(r.amount)}
                  <span className="ml-2 text-xs text-muted-foreground">
                    {total ? Math.round((r.amount / total) * 100) : 0}%
                  </span>
                </span>
              </li>
            ))}
          </ul>
        </div>
      ) : (
        <p className="px-4 py-10 text-center text-sm text-muted-foreground">{empty}</p>
      )}
    </Panel>
  );
};

export default function HomePage() {
  const { canAccess, isReady: ready } = useCan();
  const mayOverview =
    canAccess('Accounts', 'view-all') || canAccess('GeneralLedger', 'income-statement') || canAccess('Ledger', 'view-income-statement');
  const [picked, setPicked] = useState<View>('overview');
  const view: View = picked === 'overview' && !mayOverview ? 'collections' : picked;
  const side: Side = view === 'expense' ? 'expense' : 'collections';
  const [scope, setScope] = useState<ReportScopeMode>('branch');
  const [preset, setPreset] = useState<Preset>('month');
  const [custom, setCustom] = useState<DateRangeValue>({});

  const range = useMemo(() => {
    if (preset !== 'custom') return presetRange(preset);
    if (!custom.from) return presetRange('month');
    return { from: custom.from, to: custom.to || custom.from };
  }, [preset, custom]);

  const query = useQuery({
    queryKey: ['books-home', range.from, range.to, scope],
    queryFn: async () =>
      (
        await axios.get<HomeData>('/accounting/dashboard/home', {
          params: { ...range, scope: scope === 'organization' ? scope : undefined },
        })
      ).data,
    enabled: ready && view !== 'overview',
    placeholderData: keepPreviousData,
  });
  const data = query.data;
  const block = data?.[side];
  const series = (data?.series ?? []).map((r) => ({
    day: new Date(r.date).toLocaleDateString(undefined, { day: 'numeric', month: 'short' }),
    amount: side === 'collections' ? r.moneyIn : r.moneyOut,
  }));

  return (
    <RootLayout>
      <PageContainer className="flex flex-col gap-5">
        <Tabs<View>
          className="mb-0"
          tabs={[
            ...(mayOverview ? [{ id: 'overview' as const, label: 'Overview' }] : []),
            { id: 'collections', label: 'Collections', count: data?.collections.count },
            { id: 'expense', label: 'Spending', count: data?.expense.count },
          ]}
          value={view}
          onChange={setPicked}
        />
        <div className="flex flex-wrap items-center gap-2">
          <Tabs<Preset> variant="pills" tabs={PRESETS} value={preset} onChange={setPreset} />
          <DateRangePicker
            className="w-auto min-w-[200px]"
            placeholder="Custom"
            clearable
            value={preset === 'custom' ? custom : {}}
            onChange={(v) => {
              setCustom(v);
              setPreset(v.from ? 'custom' : 'month');
            }}
          />
          <LocationScopeSelect value={scope} onChange={setScope} />
        </div>

        {!ready ? (
          <OverviewLoading />
        ) : view === 'overview' ? (
          <OverviewTab from={range.from} to={range.to} scope={scope} />
        ) : query.error ? (
          <ErrorState error={query.error} onRetry={() => void query.refetch()} />
        ) : (
          <>
            <div className="grid gap-4 lg:grid-cols-[1fr_1fr_2fr]">
              <StatCard
                label={side === 'collections' ? 'Total collected' : 'Total spend'}
                value={query.isLoading ? <ValueSkeleton /> : xaf(block?.total ?? 0)}
                hint={side === 'collections' ? 'Money into cash and bank accounts' : 'Money out of cash and bank accounts'}
              />
              <StatCard
                label="Transactions"
                value={query.isLoading ? <ValueSkeleton className="sm:w-16" /> : formatAmount(block?.count ?? 0)}
                hint="Posted journals in the period"
              />
              {block ? (
                <UpcomingPanel
                  title={side === 'collections' ? 'Upcoming payments' : 'Upcoming bills'}
                  data={block.upcoming}
                  noun={side === 'collections' ? 'invoice' : 'bill'}
                  href={side === 'collections' ? '/account_receivables/invoice' : '/account_payables/bills'}
                />
              ) : (
                <Panel className="flex h-full min-h-40 flex-col p-0">
                  <p className="border-b border-black/[0.06] bg-brand-subtle/50 px-4 py-3 text-sm font-medium">
                    {side === 'collections' ? 'Upcoming payments' : 'Upcoming bills'}
                  </p>
                  <div className="grid flex-1 grid-cols-2 divide-black/[0.06] sm:grid-cols-4 sm:divide-x" aria-busy="true">
                    {[0, 1, 2, 3].map((i) => (
                      <div key={i} className="flex flex-col items-center justify-center gap-2 px-3 py-4">
                        <HintSkeleton className="w-12" />
                        <InlineValueSkeleton />
                        <HintSkeleton className="h-2.5 w-14" />
                      </div>
                    ))}
                  </div>
                </Panel>
              )}
            </div>

            <Panel className="p-4">
              <p className="mb-3 text-sm font-medium">
                {side === 'collections' ? 'Collections by day' : 'Spend by day'}
              </p>
              <div className="h-[260px]">
                {series.length ? (
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={series} margin={{ top: 4, right: 8, left: 8, bottom: 0 }}>
                      <CartesianGrid vertical={false} stroke="#eee" />
                      <XAxis dataKey="day" tickLine={false} axisLine={false} fontSize={11} />
                      <YAxis tickLine={false} axisLine={false} fontSize={11} width={70} tickFormatter={(v) => formatAmount(v)} />
                      <Tooltip formatter={(v: number) => xaf(v)} cursor={{ fill: 'rgba(11,93,30,0.05)' }} />
                      <Bar dataKey="amount" fill="#a3e635" radius={[2, 2, 0, 0]} maxBarSize={36} />
                    </BarChart>
                  </ResponsiveContainer>
                ) : query.isLoading ? (
                  <ChartSkeleton className="h-[260px]" />
                ) : (
                  <div className="flex h-full items-center justify-center text-sm text-muted-foreground">
                    No money movements in this period.
                  </div>
                )}
              </div>
            </Panel>

            {query.isLoading ? (
              <div className="grid gap-4 lg:grid-cols-2">
                <Panel className="p-0">
                  <p className="border-b border-black/[0.06] bg-brand-subtle/50 px-4 py-3 text-sm font-medium">
                    {side === 'collections' ? 'Collections by account' : 'Expense by category'}
                  </p>
                  {side === 'collections' ? <RowsSkeleton /> : <DonutSkeleton />}
                </Panel>
                <Panel className="p-0">
                  <p className="border-b border-black/[0.06] bg-brand-subtle/50 px-4 py-3 text-sm font-medium">
                    {side === 'collections' ? 'Top income drivers' : 'Expense by vendor'}
                  </p>
                  <RowsSkeleton />
                </Panel>
              </div>
            ) : null}
            {data && side === 'collections' ? (
              <div className="grid gap-4 lg:grid-cols-2">
                <RankedList
                  title="Collections by account"
                  rows={data.collections.byMethod}
                  empty="No collections posted in this period."
                />
                <RankedList
                  title="Top income drivers"
                  rows={data.collections.topIncome}
                  empty="No income posted in this period."
                />
              </div>
            ) : null}
            {data && side === 'expense' ? (
              <div className="grid gap-4 lg:grid-cols-2">
                <DonutList
                  title="Expense by category"
                  rows={data.expense.byCategory}
                  empty="No expenses posted in this period."
                />
                <RankedList title="Expense by vendor" rows={data.expense.byVendor} empty="No vendor bills in this period." />
              </div>
            ) : null}
          </>
        )}
      </PageContainer>
    </RootLayout>
  );
}
