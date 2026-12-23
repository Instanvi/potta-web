'use client';

import { useState } from 'react';
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import RootLayout from '@/app/(routes)/layout';
import { ErrorState, PageContainer, Panel, StatusBadge, Tabs } from '@/app/(routes)/_shared/states';
import { EntityOverview, formatXaf, useOverviewPeriod } from '@/app/(routes)/_shared/EntityOverview';
import { type SummaryBucket, useEntitySummary } from '@/app/(routes)/_shared/useEntitySummary';
import { formatAmount, formatDate } from '@/app/(routes)/_shared/format';
import { paymentMethodDisplayLabel } from '@/lib/payment-method-labels';
import { BooksResourcePage, type BooksResourcePageProps } from './BooksResourcePage';
import { ChartSkeleton, RowsSkeleton } from '@/components/skeletons/blocks';

type PaymentSummaryResponse = {
  total: SummaryBucket;
  applied: SummaryBucket;
  unapplied: SummaryBucket;
  byMethod: Array<{ method: string; count: number; amount: number }>;
  series: Array<{ date: string; amount: number }>;
  recent: Array<{
    uuid: string;
    paymentDate: string;
    method: string;
    amount: number;
    reference?: string | null;
    applied: boolean;
  }>;
};

type PaymentsTab = 'overview' | 'transactions';

interface PaymentsDashboardPageProps {
  side: 'ar' | 'ap';
  resourceProps: Omit<BooksResourcePageProps, 'embedded' | 'summary'>;
}

export function PaymentsDashboardPage({ side, resourceProps }: PaymentsDashboardPageProps) {
  const [tab, setTab] = useState<PaymentsTab>('overview');
  const period = useOverviewPeriod('all');
  const endpoint = side === 'ar' ? '/ar-payments/summary' : '/ap-payments/summary';

  const { data, isLoading, error, refetch } = useEntitySummary<PaymentSummaryResponse>(
    endpoint,
    period.range,
  );

  const series = (data?.series ?? []).map((pt) => ({
    day: new Date(pt.date).toLocaleDateString(undefined, { day: 'numeric', month: 'short' }),
    amount: pt.amount,
  }));

  const byMethod = data?.byMethod ?? [];
  const recent = data?.recent ?? [];
  const isAr = side === 'ar';

  return (
    <RootLayout>
      <PageContainer className="flex flex-col gap-5">
        <Tabs<PaymentsTab>
          className="mb-0"
          tabs={[
            { id: 'overview', label: 'Overview' },
            { id: 'transactions', label: 'Transactions', count: data?.total?.count },
          ]}
          value={tab}
          onChange={setTab}
        />

        {tab === 'overview' ? (
          error ? (
            <ErrorState error={error} onRetry={() => void refetch()} />
          ) : (
            <div className="flex flex-col gap-5">
              <EntityOverview
                title={isAr ? 'Payments received overview' : 'Bill payments overview'}
                variant="banner"
                period={period}
                isLoading={isLoading}
                stats={[
                  {
                    label: isAr ? 'Total received' : 'Total paid',
                    value: formatXaf(data?.total?.amount),
                    hint: `${data?.total?.count ?? 0} payments`,
                  },
                  {
                    label: isAr ? 'Applied to invoices' : 'Applied to bills',
                    value: formatXaf(data?.applied?.amount),
                    hint: `${data?.applied?.count ?? 0} applied`,
                    tone: 'success',
                  },
                  {
                    label: 'Unapplied',
                    value: formatXaf(data?.unapplied?.amount),
                    hint: `${data?.unapplied?.count ?? 0} unapplied`,
                  },
                  {
                    label: 'Payment methods',
                    value: byMethod.length,
                    hint: byMethod[0]
                      ? `Top: ${paymentMethodDisplayLabel(byMethod[0].method)}`
                      : 'No activity yet',
                  },
                ]}
              />

              <Panel className="p-4">
                <p className="mb-3 text-sm font-medium">
                  {isAr ? 'Collections by day' : 'Payments by day'}
                </p>
                <div className="h-[260px]">
                  {series.length ? (
                    <ResponsiveContainer width="100%" height="100%">
                      <BarChart data={series} margin={{ top: 4, right: 8, left: 8, bottom: 0 }}>
                        <CartesianGrid vertical={false} stroke="#eee" />
                        <XAxis dataKey="day" tickLine={false} axisLine={false} fontSize={11} />
                        <YAxis
                          tickLine={false}
                          axisLine={false}
                          fontSize={11}
                          width={70}
                          tickFormatter={(v) => formatAmount(v)}
                        />
                        <Tooltip
                          formatter={(v: number) => formatXaf(v)}
                          cursor={{ fill: 'rgba(11,93,30,0.05)' }}
                        />
                        <Bar dataKey="amount" fill="#a3e635" radius={[2, 2, 0, 0]} maxBarSize={36} />
                      </BarChart>
                    </ResponsiveContainer>
                  ) : isLoading ? (
                    <ChartSkeleton className="h-[260px]" />
                  ) : (
                    <div className="flex h-full items-center justify-center text-sm text-muted-foreground">
                      No payments recorded in this period.
                    </div>
                  )}
                </div>
              </Panel>

              <div className="grid gap-4 lg:grid-cols-2">
                <Panel className="p-0">
                  <p className="border-b border-black/[0.06] bg-table-head px-4 py-3 text-sm font-medium">
                    {isAr ? 'Collections by method' : 'Payments by method'}
                  </p>
                  {byMethod.length ? (
                    <ul className="divide-y divide-black/[0.06] px-4">
                      {byMethod.map((row) => (
                        <li
                          key={row.method}
                          className="flex items-center justify-between gap-3 py-3 text-sm"
                        >
                          <div className="min-w-0">
                            <p className="truncate font-medium">
                              {paymentMethodDisplayLabel(row.method)}
                            </p>
                            <p className="text-xs text-muted-foreground">
                              {row.count} {row.count === 1 ? 'payment' : 'payments'}
                            </p>
                          </div>
                          <span className="shrink-0 font-medium tabular-nums">
                            {formatXaf(row.amount)}
                          </span>
                        </li>
                      ))}
                    </ul>
                  ) : isLoading ? (
                    <RowsSkeleton sub />
                  ) : (
                    <p className="px-4 py-10 text-center text-sm text-muted-foreground">
                      No payment methods recorded yet.
                    </p>
                  )}
                </Panel>

                <Panel className="p-0">
                  <p className="border-b border-black/[0.06] bg-table-head px-4 py-3 text-sm font-medium">
                    Recent transactions
                  </p>
                  {recent.length ? (
                    <ul className="divide-y divide-black/[0.06] px-4">
                      {recent.map((tx) => (
                        <li
                          key={tx.uuid}
                          className="flex items-center justify-between gap-3 py-3 text-sm"
                        >
                          <div className="min-w-0">
                            <p className="truncate font-medium">
                              {paymentMethodDisplayLabel(tx.method)}
                              {tx.reference ? ` · ${tx.reference}` : ''}
                            </p>
                            <p className="text-xs text-muted-foreground">
                              {formatDate(tx.paymentDate)}
                            </p>
                          </div>
                          <div className="flex shrink-0 items-center gap-2">
                            <StatusBadge tone={tx.applied ? 'success' : 'neutral'}>
                              {tx.applied ? 'Applied' : 'Unapplied'}
                            </StatusBadge>
                            <span className="font-medium tabular-nums">
                              {formatXaf(tx.amount)}
                            </span>
                          </div>
                        </li>
                      ))}
                    </ul>
                  ) : isLoading ? (
                    <RowsSkeleton sub badge />
                  ) : (
                    <p className="px-4 py-10 text-center text-sm text-muted-foreground">
                      No recent transactions.
                    </p>
                  )}
                </Panel>
              </div>
            </div>
          )
        ) : (
          <BooksResourcePage embedded {...resourceProps} />
        )}
      </PageContainer>
    </RootLayout>
  );
}
