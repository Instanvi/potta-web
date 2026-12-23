'use client';

import type { ReactNode } from 'react';
import Link from 'next/link';
import { keepPreviousData, useQuery } from '@tanstack/react-query';
import { CheckCircle, Info, Warning, WarningOctagon } from '@phosphor-icons/react';
import { formatAmount } from '@/app/(routes)/_shared/format';
import { ErrorState, Panel, StatCard } from '@/app/(routes)/_shared/states';
import { Skeleton } from '@/components/ui/loaders';
import { cn } from '@/lib/utils';
import { fetchInsights, type Insight, type InsightsParams, type Metric } from '../_utils/insights';
import { ChartCard, CHART_COLORS, Columns, TrendLines } from './charts';
import { ChartSkeleton, HintSkeleton, RankRowsSkeleton, ValueSkeleton } from '@/components/skeletons/blocks';

const xaf = (n: number) => `XAF ${formatAmount(Math.round(n))}`;
const WEEKDAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];

const TONES = {
  bad: { icon: WarningOctagon, className: 'text-destructive', label: 'Urgent' },
  warning: { icon: Warning, className: 'text-[#B45309]', label: 'Needs attention' },
  good: { icon: CheckCircle, className: 'text-success', label: 'Good news' },
  info: { icon: Info, className: 'text-[#2563EB]', label: 'Worth knowing' },
} as const;

const day = (date: string, options: Intl.DateTimeFormatOptions) =>
  new Date(`${date}T00:00:00Z`).toLocaleDateString('en-GB', { ...options, timeZone: 'UTC' });

/** "+12% on the period before". `lowerIsBetter` turns the color around for costs. */
function Change({ metric, unit = '%', lowerIsBetter }: { metric: Metric; unit?: '%' | 'points'; lowerIsBetter?: boolean }) {
  const change = unit === 'points' ? Math.round((metric.value - metric.previous) * 10) / 10 : metric.change;
  if (change === null || (unit === 'points' && !metric.previous)) return <>Nothing to compare with yet</>;
  if (change === 0) return <>Same as the period before</>;
  const good = change > 0 !== !!lowerIsBetter;
  return (
    <>
      <span className={cn('font-medium', good ? 'text-success' : 'text-destructive')}>
        {change > 0 ? '▲' : '▼'} {Math.abs(change)}
        {unit === '%' ? '%' : ' points'}
      </span>{' '}
      on the period before
    </>
  );
}

const Section = ({
  title,
  action,
  className,
  children,
}: {
  title: string;
  action?: { href: string; label: string };
  className?: string;
  children: ReactNode;
}) => (
  <Panel className={cn('flex min-w-0 flex-col p-0', className)}>
    <div className="flex items-center justify-between gap-3 border-b border-black/[0.06] px-4 py-3">
      <h3 className="text-sm font-medium">{title}</h3>
      {action ? (
        <Link href={action.href} className="shrink-0 text-xs text-primary hover:underline">
          {action.label}
        </Link>
      ) : null}
    </div>
    {children}
  </Panel>
);

const Empty = ({ children }: { children: ReactNode }) => (
  <p className="px-4 py-10 text-center text-sm text-muted-foreground">{children}</p>
);

/** Name, a bar for its size against the largest, and the figure. */
const RankRow = ({ name, note, value, share }: { name: string; note?: ReactNode; value: string; share: number }) => (
  <li className="px-4 py-3">
    <div className="flex items-baseline justify-between gap-3 text-sm">
      <span className="truncate">{name}</span>
      <span className="shrink-0 font-medium tabular-nums">{value}</span>
    </div>
    <div className="mt-1.5 h-1 rounded-full bg-black/[0.06]">
      <div className="h-1 rounded-full" style={{ width: `${Math.max(2, share)}%`, background: CHART_COLORS.income }} />
    </div>
    {note ? <p className="mt-1 text-xs text-muted-foreground">{note}</p> : null}
  </li>
);

function InsightList({ insights }: { insights: Insight[] }) {
  if (!insights.length) return <Empty>Nothing needs your attention in this period.</Empty>;
  return (
    <ul className="grid divide-y divide-black/[0.06] lg:grid-cols-2 lg:divide-y-0">
      {insights.map((item) => {
        const { icon: Icon, className, label } = TONES[item.tone];
        const body = (
          <>
            <Icon size={20} weight="fill" className={cn('mt-0.5 shrink-0', className)} aria-label={label} />
            <span className="min-w-0">
              <span className="block text-sm font-medium">{item.title}</span>
              <span className="mt-0.5 block text-sm text-muted-foreground">{item.detail}</span>
            </span>
          </>
        );
        return (
          <li key={item.id}>
            {item.href ? (
              <Link href={item.href} className="flex gap-3 px-4 py-3 hover:bg-brand-subtle/50">
                {body}
              </Link>
            ) : (
              <div className="flex gap-3 px-4 py-3">{body}</div>
            )}
          </li>
        );
      })}
    </ul>
  );
}

/** Same titles and order as the page, so only the figures appear later. */
export const OverviewLoading = () => (
  <div className="flex min-w-0 flex-col gap-4" aria-busy="true">
    <Section title="What to know">
      <ul className="grid lg:grid-cols-2">
        {[0, 1, 2, 3, 4, 5].map((i) => (
          <li key={i} className="flex gap-3 px-4 py-3">
            <Skeleton className="mt-0.5 size-5 shrink-0 rounded-full" />
            <span className="flex-1 space-y-2">
              <Skeleton className={i % 2 ? 'h-3.5 w-2/5' : 'h-3.5 w-1/2'} />
              <Skeleton className={i % 2 ? 'h-3 w-3/4' : 'h-3 w-4/5'} />
            </span>
          </li>
        ))}
      </ul>
    </Section>
    <div className="grid grid-cols-2 gap-3 sm:gap-4 xl:grid-cols-4">
      {[
        'Income', 'Expenses', 'Net profit', 'Profit margin', 'Sales', 'Average sale', 'Customers who bought', 'Customers pay after',
      ].map((label) => (
        <StatCard key={label} label={label} value={<ValueSkeleton />} hint={<HintSkeleton />} />
      ))}
    </div>
    <Panel className="p-4">
      <h3 className="mb-3 text-sm font-medium">Income, expenses and profit</h3>
      <ChartSkeleton kind="lines" legend={3} />
    </Panel>
    <div className="grid min-w-0 gap-4 lg:grid-cols-2 [&>*]:min-w-0">
      <Panel className="p-4">
        <h3 className="mb-3 text-sm font-medium">Income against the period before</h3>
        <ChartSkeleton kind="lines" legend={2} />
      </Panel>
      <Panel className="p-4">
        <h3 className="mb-3 text-sm font-medium">Cash in the next 13 weeks</h3>
        <ChartSkeleton kind="lines" lines={1} />
      </Panel>
      <Panel className="p-4">
        <h3 className="mb-3 text-sm font-medium">Till sales by weekday</h3>
        <ChartSkeleton bars={7} />
      </Panel>
      <Panel className="p-4">
        <h3 className="mb-3 text-sm font-medium">Till sales by hour</h3>
        <ChartSkeleton bars={10} />
      </Panel>
      <Section title="Best-selling products">
        <RankRowsSkeleton />
      </Section>
      <Section title="Best customers">
        <RankRowsSkeleton />
      </Section>
    </div>
  </div>
);

export function OverviewTab(params: InsightsParams) {
  const { data, error, isLoading, isPlaceholderData, refetch } = useQuery({
    queryKey: ['books-home', 'insights', params],
    queryFn: () => fetchInsights(params),
    // Changing the period or location keeps the figures on screen until the new ones arrive.
    placeholderData: keepPreviousData,
  });
  if (error) return <ErrorState error={error} onRetry={() => void refetch()} />;
  if (isLoading || !data) return <OverviewLoading />;

  const { metrics: m, trend, stock, cashForecast: cash, daysToPay } = data;
  const label = (date: string) => day(date, trend.bucket === 'month' ? { month: 'short', year: '2-digit' } : { day: 'numeric', month: 'short' });
  const trendRows = trend.points.map((p) => ({ ...p, label: label(p.date) }));
  const forecastRows = [
    { label: 'Now', balance: cash.cashNow, incoming: 0, outgoing: 0 },
    ...cash.points.map((p) => ({ ...p, label: day(p.date, { day: 'numeric', month: 'short' }) })),
  ];
  const hours = data.salesByHour.filter((h) => h.count > 0).map((h) => h.hour);
  const hourRows = data.salesByHour
    .filter((h) => h.hour >= Math.min(...hours) && h.hour <= Math.max(...hours))
    .map((h) => ({ label: `${h.hour}h`, amount: h.amount }));
  const weekdayRows = data.salesByWeekday.map((d) => ({ label: WEEKDAYS[d.day - 1], amount: d.amount }));
  const bestProduct = data.topProducts[0]?.revenue || 1;
  const bestCustomer = data.topCustomers[0]?.revenue || 1;
  const bucketName = { day: 'Day', week: 'Week from', month: 'Month' }[trend.bucket];
  const sales = { key: 'amount', label: 'Sales', color: CHART_COLORS.income };

  return (
    <div
      aria-busy={isPlaceholderData}
      className={cn('flex min-w-0 flex-col gap-4 transition-opacity', isPlaceholderData && 'pointer-events-none opacity-50')}
    >
      <Section title="What to know">
        <InsightList insights={data.insights} />
      </Section>

      <div className="grid grid-cols-2 gap-3 sm:gap-4 xl:grid-cols-4">
        <StatCard label="Income" value={xaf(m.income.value)} hint={<Change metric={m.income} />} />
        <StatCard label="Expenses" value={xaf(m.expenses.value)} hint={<Change metric={m.expenses} lowerIsBetter />} />
        <StatCard
          label="Net profit"
          value={xaf(m.profit.value)}
          tone={m.profit.value < 0 ? 'destructive' : 'default'}
          hint={<Change metric={m.profit} />}
        />
        <StatCard label="Profit margin" value={`${Math.round(m.margin.value * 10) / 10}%`} hint={<Change metric={m.margin} unit="points" />} />
        <StatCard label="Sales" value={formatAmount(m.salesCount.value)} hint={<Change metric={m.salesCount} />} />
        <StatCard label="Average sale" value={xaf(m.averageSale.value)} hint={<Change metric={m.averageSale} />} />
        <StatCard
          label="Customers who bought"
          value={formatAmount(m.activeCustomers.value)}
          hint={`${formatAmount(m.newCustomers.value)} for the first time`}
        />
        <StatCard
          label="Customers pay after"
          value={daysToPay.customers ? `${daysToPay.customers.days} days` : '—'}
          hint={daysToPay.suppliers ? `You pay suppliers after ${daysToPay.suppliers.days} days` : 'From invoice to payment, on average'}
        />
      </div>

      <ChartCard
        title="Income, expenses and profit"
        rows={trendRows}
        labelKey="label"
        labelTitle={bucketName}
        empty="No income or expenses posted in this period."
        series={[
          { key: 'income', label: 'Income', color: CHART_COLORS.income },
          { key: 'expenses', label: 'Expenses', color: CHART_COLORS.expenses },
          { key: 'profit', label: 'Profit', color: CHART_COLORS.profit },
        ]}
      >
        <TrendLines
          rows={trendRows}
          labelKey="label"
          series={[
            { key: 'income', label: 'Income', color: CHART_COLORS.income },
            { key: 'expenses', label: 'Expenses', color: CHART_COLORS.expenses },
            { key: 'profit', label: 'Profit', color: CHART_COLORS.profit },
          ]}
        />
      </ChartCard>

      <div className="grid min-w-0 gap-4 lg:grid-cols-2 [&>*]:min-w-0">
        <ChartCard
          title="Income against the period before"
          note={`Compared with ${day(data.previousPeriod.from, { day: 'numeric', month: 'short' })} – ${day(data.previousPeriod.to, { day: 'numeric', month: 'short' })}`}
          rows={trendRows}
          labelKey="label"
          labelTitle={bucketName}
          empty="No income in either period."
          series={[
            { key: 'income', label: 'This period', color: CHART_COLORS.income },
            { key: 'previousIncome', label: 'Period before', color: CHART_COLORS.previous },
          ]}
        >
          <TrendLines
            rows={trendRows}
            labelKey="label"
            series={[
              { key: 'previousIncome', label: 'Period before', color: CHART_COLORS.previous },
              { key: 'income', label: 'This period', color: CHART_COLORS.income },
            ]}
          />
        </ChartCard>
        <ChartCard
          title="Cash in the next 13 weeks"
          note={
            cash.lateReceivables.count
              ? `If everything is paid on its due date. ${xaf(cash.lateReceivables.amount)} of late invoices is not counted.`
              : 'If everything is paid on its due date.'
          }
          rows={forecastRows}
          labelKey="label"
          labelTitle="Week ending"
          empty="No cash and nothing due."
          series={[{ key: 'balance', label: 'Cash', color: CHART_COLORS.profit }]}
        >
          <TrendLines rows={forecastRows} labelKey="label" series={[{ key: 'balance', label: 'Cash', color: CHART_COLORS.profit }]} />
        </ChartCard>
        <ChartCard title="Till sales by weekday" rows={weekdayRows} labelKey="label" labelTitle="Day" empty="No till sales in this period." series={[sales]}>
          <Columns rows={weekdayRows} labelKey="label" series={sales} />
        </ChartCard>
        <ChartCard title="Till sales by hour" rows={hourRows} labelKey="label" labelTitle="Hour" empty="No till sales in this period." series={[sales]}>
          <Columns rows={hourRows} labelKey="label" series={sales} />
        </ChartCard>

        <Section title="Best-selling products" action={{ href: '/reports/view/sales-product-summary', label: 'Full report' }}>
          {data.topProducts.length ? (
            <ul className="divide-y divide-black/[0.06]">
              {data.topProducts.map((p) => (
                <RankRow
                  key={p.id}
                  name={p.name}
                  value={xaf(p.revenue)}
                  share={(p.revenue / bestProduct) * 100}
                  note={
                    <>
                      {formatAmount(p.quantity)} sold ·{' '}
                      {p.profit === null ? (
                        'no cost set'
                      ) : (
                        <span className={p.profit < 0 ? 'text-destructive' : undefined}>
                          {`${p.profit < 0 ? 'lost' : 'earned'} ${xaf(Math.abs(p.profit))} at today's cost`}
                        </span>
                      )}
                    </>
                  }
                />
              ))}
            </ul>
          ) : (
            <Empty>No products sold in this period.</Empty>
          )}
        </Section>
        <Section title="Best customers" action={{ href: '/reports/view/sales-customer-summary', label: 'Full report' }}>
          {data.topCustomers.length ? (
            <ul className="divide-y divide-black/[0.06]">
              {data.topCustomers.map((c) => (
                <RankRow
                  key={c.id}
                  name={c.name}
                  value={xaf(c.revenue)}
                  share={(c.revenue / bestCustomer) * 100}
                  note={`${c.sales} ${c.sales === 1 ? 'sale' : 'sales'} · ${Math.round(c.share)}% of sales to named customers`}
                />
              ))}
            </ul>
          ) : (
            <Empty>No sales to named customers in this period.</Empty>
          )}
        </Section>

        <Section
          title="Stock"
          action={{ href: '/inventory', label: 'All products' }}
          className={data.locations ? undefined : 'lg:col-span-2'}
        >
          <dl className="grid grid-cols-2 gap-px bg-black/[0.06] sm:grid-cols-4">
            {[
              ['Value at cost', xaf(stock.value)],
              ['Out of stock', formatAmount(stock.outOfStock)],
              ['Low', formatAmount(stock.lowStock)],
              [`No sale in ${stock.notMoving.days} days`, xaf(stock.notMoving.value)],
            ].map(([term, value]) => (
              <div key={term} className="bg-white px-4 py-3">
                <dt className="text-xs text-muted-foreground">{term}</dt>
                <dd className="mt-1 text-sm font-medium tabular-nums">{value}</dd>
              </div>
            ))}
          </dl>
          {stock.reorder.length ? (
            <ul className="divide-y divide-black/[0.06] border-t border-black/[0.06]">
              {stock.reorder.map((p) => (
                <li key={p.id} className="flex items-center justify-between gap-3 px-4 py-2.5 text-sm">
                  <span className="truncate">{p.name}</span>
                  <span className={cn('shrink-0 tabular-nums', p.level <= 0 ? 'text-destructive' : 'text-[#B45309]')}>
                    {p.level <= 0 ? 'Out of stock' : `${formatAmount(p.level)} left`}
                  </span>
                </li>
              ))}
            </ul>
          ) : (
            <Empty>{stock.products ? 'Nothing to reorder.' : 'No stocked products yet.'}</Empty>
          )}
        </Section>
        {data.locations ? (
          <Section title="Locations">
            {data.locations.length ? (
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead className="bg-table-head text-left text-xs text-muted-foreground">
                    <tr>
                      <th className="px-4 py-2 font-normal">Location</th>
                      <th className="px-4 py-2 text-right font-normal">Income</th>
                      <th className="px-4 py-2 text-right font-normal">Expenses</th>
                      <th className="px-4 py-2 text-right font-normal">Profit</th>
                    </tr>
                  </thead>
                  <tbody>
                    {data.locations.map((l) => (
                      <tr key={l.id} className="border-t border-black/[0.06]">
                        <td className="px-4 py-2.5">{l.name}</td>
                        <td className="whitespace-nowrap px-4 py-2.5 text-right tabular-nums">{formatAmount(l.income)}</td>
                        <td className="whitespace-nowrap px-4 py-2.5 text-right tabular-nums">{formatAmount(l.expenses)}</td>
                        <td className={cn('whitespace-nowrap px-4 py-2.5 text-right tabular-nums', l.profit < 0 && 'text-destructive')}>
                          {formatAmount(l.profit)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            ) : (
              <Empty>No location has income or expenses in this period.</Empty>
            )}
          </Section>
        ) : null}
      </div>
    </div>
  );
}
