'use client';
import Link from 'next/link';
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { useDashboardSummary } from '../account_payables/hooks';
import { DashboardSide } from '../account_payables/utils/types';
import { formatCompact } from '../account_payables/utils/format';
import { formatXaf } from './EntityOverview';
import { formatDate } from './format';
import { EmptyState, ErrorState, Panel, StatusBadge } from './states';
import { EntityOverview, useOverviewPeriod } from './EntityOverview';
import { Skeleton } from '@potta/components/ui/loaders';

const COPY: Record<DashboardSide, { party: string; docs: string; listHref: string; topTitle: string }> = {
  ar: { party: 'Customer', docs: 'invoices', listHref: '/account_receivables/invoice', topTitle: 'Top customers owing' },
  ap: { party: 'Vendor', docs: 'bills', listHref: '/account_payables/bills', topTitle: 'Top vendors owed' },
};

const AGING_LABELS = [
  { key: 'current', label: 'Current' },
  { key: 'days30', label: '1–30 days' },
  { key: 'days60', label: '31–60 days' },
  { key: 'days90', label: '61–90 days' },
  { key: 'over90', label: '90+ days' },
] as const;

const statusTone = (status: string) => {
  const s = status.toUpperCase();
  if (s === 'PAID') return 'success';
  if (s === 'OVERDUE' || s === 'REJECTED' || s === 'CANCELLED') return 'danger';
  if (s === 'DRAFT') return 'neutral';
  return 'warning';
};

/** Receivables / payables overview from GET /accounting/dashboard/{ar|ap}. */
const ArApDashboard = ({ side }: { side: DashboardSide }) => {
  const copy = COPY[side];
  const period = useOverviewPeriod('month');
  const range = period.range;
  const invalid = !!range.from && !!range.to && range.from > range.to;
  const { data, isLoading, error, refetch } = useDashboardSummary(side, invalid ? {} : range);

  const totals = data?.totals;
  const aging = data?.aging;
  const top = Array.isArray(data?.top) ? data.top : [];
  const recent = Array.isArray(data?.recent) ? data.recent : [];
  const agingData = AGING_LABELS.map((b) => ({
    label: b.label,
    amount: Number(aging?.[b.key] ?? 0),
  }));
  const totalOutstanding = agingData.reduce((s, b) => s + b.amount, 0);
  const hasDashboard =
    !!data &&
    !!totals &&
    typeof totals.open === 'number' &&
    typeof totals.overdue === 'number';

  return (
    <div className="flex flex-col gap-5">
      <EntityOverview
        title={side === 'ar' ? 'Receivables overview' : 'Payables overview'}
        variant="banner"
        period={period}
        isLoading={isLoading}
        stats={[
          {
            label: `Open ${copy.docs}`,
            value: formatXaf(totals?.open ?? 0),
            hint: `${totals?.openCount ?? 0} open`,
          },
          {
            label: 'Overdue',
            value: formatXaf(totals?.overdue ?? 0),
            hint: `${totals?.overdueCount ?? 0} past due`,
            tone: (totals?.overdue ?? 0) > 0 ? 'destructive' : 'default',
          },
          {
            label: 'Paid in period',
            value: formatXaf(totals?.paidInPeriod ?? 0),
            hint: `${totals?.paidCountInPeriod ?? 0} paid`,
            tone: 'success',
          },
          {
            label: 'Drafts',
            value: totals?.draftCount ?? 0,
            hint: `${totals?.draftCount ?? 0} not issued`,
          },
        ]}
      />
      {invalid ? (
        <p className="text-sm text-destructive">The start date must be before the end date.</p>
      ) : isLoading ? (
        <div className="flex w-full max-w-[1280px] flex-col gap-5" aria-busy="true">
          <div className="grid gap-4 lg:grid-cols-3">
            <Panel className="p-4 lg:col-span-2">
              <Skeleton className="mb-3 h-4 w-16" />
              <Skeleton className="h-64 w-full" />
            </Panel>
            <Panel className="p-4">
              <Skeleton className="mb-3 h-4 w-32" />
              <div className="space-y-3 py-4">
                <Skeleton className="h-4 w-full" />
                <Skeleton className="h-4 w-5/6" />
                <Skeleton className="h-4 w-4/6" />
              </div>
            </Panel>
          </div>
          <Panel className="overflow-hidden p-4">
            <Skeleton className="mb-4 h-4 w-36" />
            <div className="space-y-3">
              {Array.from({ length: 5 }).map((_, i) => (
                <Skeleton key={i} className="h-8 w-full" />
              ))}
            </div>
          </Panel>
        </div>
      ) : error ? (
        <ErrorState error={error} onRetry={() => refetch()} />
      ) : !hasDashboard || !totals ? (
        <EmptyState
          title="Dashboard unavailable"
          description="Receivables data did not load in the expected shape. Try refreshing."
        />
      ) : (
        <div className="flex w-full max-w-[1280px] flex-col gap-5">
          <div className="grid gap-4 lg:grid-cols-3">
            <Panel className="p-4 lg:col-span-2">
              <div className="mb-3 flex items-baseline justify-between">
                <p className="text-sm font-medium">Aging</p>
                <p className="text-xs text-muted-foreground">Outstanding {formatXaf(totalOutstanding)}</p>
              </div>
              {totalOutstanding === 0 ? (
                <p className="py-16 text-center text-sm text-muted-foreground">Nothing outstanding.</p>
              ) : (
                <div className="h-64">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={agingData} margin={{ top: 8, right: 8, left: 0, bottom: 0 }}>
                      <CartesianGrid strokeDasharray="3 3" vertical={false} />
                      <XAxis dataKey="label" tick={{ fontSize: 12 }} />
                      <YAxis tickFormatter={(v) => formatCompact(Number(v))} tick={{ fontSize: 12 }} width={48} />
                      <Tooltip formatter={(v) => formatXaf(Number(v))} />
                      <Bar dataKey="amount" name="Amount" fill="#005D1F" />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              )}
            </Panel>

            <Panel className="p-4">
              <p className="mb-3 text-sm font-medium">{copy.topTitle}</p>
              {top.length === 0 ? (
                <p className="py-16 text-center text-sm text-muted-foreground">No open balances.</p>
              ) : (
                <ul className="divide-y divide-black/[0.06]">
                  {top.map((t) => (
                    <li key={t.referenceId} className="flex justify-between gap-3 py-2 text-sm">
                      <span className="truncate">{t.name}</span>
                      <span className="tabular-nums">{formatXaf(t.balance)}</span>
                    </li>
                  ))}
                </ul>
              )}
            </Panel>
          </div>

          <Panel className="overflow-hidden">
            <div className="flex items-center justify-between border-b border-black/[0.06] px-4 py-3">
              <p className="text-sm font-medium">Recent {copy.docs}</p>
              <Link href={copy.listHref} className="text-sm text-primary hover:underline">
                View all
              </Link>
            </div>
            {recent.length === 0 ? (
              <EmptyState title={`No ${copy.docs} yet`} />
            ) : (
              <table className="w-full text-sm">
                <thead className="bg-table-head text-left text-xs text-muted-foreground">
                  <tr>
                    <th className="px-4 py-2 font-normal">Number</th>
                    <th className="px-4 py-2 font-normal">{copy.party}</th>
                    <th className="px-4 py-2 font-normal">Issued</th>
                    <th className="px-4 py-2 font-normal">Due</th>
                    <th className="px-4 py-2 font-normal">Status</th>
                    <th className="px-4 py-2 text-right font-normal">Total</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#EEEEEE]">
                  {recent.map((r) => (
                    <tr key={r.uuid}>
                      <td className="px-4 py-2">{r.code}</td>
                      <td className="px-4 py-2">{r.party ?? '—'}</td>
                      <td className="px-4 py-2">{formatDate(r.issuedDate)}</td>
                      <td className="px-4 py-2">{formatDate(r.dueDate)}</td>
                      <td className="px-4 py-2">
                        <StatusBadge tone={statusTone(r.status)}>{r.status}</StatusBadge>
                      </td>
                      <td className="px-4 py-2 text-right tabular-nums">{formatXaf(r.total)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </Panel>
        </div>
      )}
    </div>
  );
};

export default ArApDashboard;
