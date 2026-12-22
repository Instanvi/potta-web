'use client';

import { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { ColumnDef } from '@tanstack/react-table';
import { DataTable, useDataTableHandle } from '@potta/components/ui/data-table';
import { DataTableViewOptions } from '@potta/components/ui/data-table-view-options';
import Search from '@potta/components/search';
import { DatePicker, DateRangePicker } from '@potta/components/ui/date-picker';
import { DocumentSellerHeader } from '@/components/documents/document-seller-header';
import { ReportExportMenu } from '@/components/report-export-menu';
import { formatAmount, today, startOfMonth, toDateInput } from '../../_shared/format';
import { EmptyState, ErrorState, ListToolbar } from '../../_shared/states';
import Select from '@potta/components/select';
import { TableSkeleton } from '@potta/components/ui/loaders';
import { cn } from '@potta/lib/utils';
import { useReportRun } from '../hooks';
import type { ReportColumn } from '../utils/api';
import { ReportPageShell } from './ReportPageShell';
import { loadReportScope } from '@/lib/reports-catalog';
import { accountLabel, cashAccounts, loadChartAccounts, type ChartAccount } from '@/lib/chart-accounts';
import { useRouter } from 'next/navigation';

const ACCOUNT_REPORTS = new Set([
  'account-activity',
  'txn-detail-account',
  'money-in-out-detail',
]);

function formatCell(value: unknown, type: ReportColumn['type']) {
  if (value == null || value === '') return '—';
  if (type === 'money') return formatAmount(value);
  if (type === 'number') return Number(value).toLocaleString();
  return String(value);
}

export type ReportMode = 'range' | 'asOf' | 'compareDates' | 'comparePeriods';

type Range = { from?: string; to?: string };

/** The calendar month before this one, the usual period to compare with. */
function previousMonth(): Range {
  const now = new Date();
  return {
    from: toDateInput(new Date(now.getFullYear(), now.getMonth() - 1, 1)),
    to: toDateInput(new Date(now.getFullYear(), now.getMonth(), 0)),
  };
}

/** Totals come back as keys; use the column label when there is one. */
function totalLabel(key: string, columns: ReportColumn[]) {
  const column = columns.find((c) => c.key === key);
  if (column) return column.label;
  const words = key.replace(/([A-Z])/g, ' $1').toLowerCase().trim();
  return words.charAt(0).toUpperCase() + words.slice(1);
}

function ReportTotals({ totals, columns, className }: { totals?: Record<string, number>; columns: ReportColumn[]; className?: string }) {
  if (!totals || !Object.keys(totals).length) return null;
  return (
    <dl className={cn('flex flex-wrap gap-x-6 gap-y-2 text-sm', className)}>
      {Object.entries(totals).map(([key, value]) => (
        <div key={key} className="flex gap-1.5">
          <dt className="text-muted-foreground">{totalLabel(key, columns)}</dt>
          <dd className="font-medium tabular-nums">{formatAmount(value)}</dd>
        </div>
      ))}
    </dl>
  );
}

export function ReportRunner({
  reportId,
  title,
  description,
  mode = 'range',
}: {
  reportId: string;
  title: string;
  description?: string;
  mode?: ReportMode;
}) {
  const [range, setRange] = useState<Range>({
    from: startOfMonth(),
    to: today(),
  });
  const [asOfDate, setAsOfDate] = useState(today());
  const [compareDate, setCompareDate] = useState(() => previousMonth().to ?? today());
  const [compareRange, setCompareRange] = useState<Range>(previousMonth);
  const [search, setSearch] = useState('');
  const searchParams = useSearchParams();
  const [accountId, setAccountId] = useState(searchParams.get('accountId') || '');
  const [accounts, setAccounts] = useState<ChartAccount[]>([]);
  const router = useRouter();

  useEffect(() => {
    if (!ACCOUNT_REPORTS.has(reportId)) return;
    void loadChartAccounts().then(setAccounts).catch(() => setAccounts([]));
  }, [reportId]);

  const params = useMemo(() => {
    const common = {
      search: search || undefined,
      scope: loadReportScope(),
      accountId: accountId || undefined,
    };
    if (mode === 'asOf') return { ...common, asOfDate };
    if (mode === 'compareDates') return { ...common, asOfDate, compareEnd: compareDate };
    const period = { ...common, startDate: range.from, endDate: range.to };
    if (mode === 'comparePeriods') {
      return { ...period, compareStart: compareRange.from, compareEnd: compareRange.to };
    }
    return { ...period, asOfDate: range.to || today() };
  }, [mode, asOfDate, compareDate, compareRange, range, search, accountId]);

  const { data, isLoading, error, refetch } = useReportRun(reportId, params);

  const rangeLabel = (r: Range) => `${r.from ?? '—'} – ${r.to ?? '—'}`;
  const periodLabel = {
    range: `Period ${rangeLabel(range)}`,
    asOf: `As of ${asOfDate}`,
    compareDates: `As of ${asOfDate} compared with ${compareDate}`,
    comparePeriods: `${rangeLabel(range)} compared with ${rangeLabel(compareRange)}`,
  }[mode];

  const { table, onTableChange } = useDataTableHandle<Record<string, unknown>>();
  const columns = useMemo<ColumnDef<Record<string, unknown>>[]>(() => {
    return (data?.columns ?? []).map((col: ReportColumn) => ({
      id: col.key,
      accessorKey: col.key,
      header: () => (
        <div className={col.type === 'money' || col.type === 'number' ? 'w-full text-right' : ''}>
          {col.label}
        </div>
      ),
      cell: ({ row }: { row: { original: Record<string, unknown> } }) => (
        <div
          className={
            col.type === 'money' || col.type === 'number'
              ? 'w-full text-right tabular-nums'
              : 'truncate'
          }
        >
          {formatCell(row.original[col.key], col.type)}
        </div>
      ),
    }));
  }, [data?.columns]);

  return (
    <ReportPageShell
      title={title}
      description={description}
      actions={
        <Link href="/reports" className="text-sm font-medium text-primary hover:underline print:hidden">
          Back to reports
        </Link>
      }
    >
      <div className="flex flex-col gap-4">
        <ListToolbar
          className="print:hidden"
          actions={
            <div className="flex flex-wrap items-center gap-2">
              {table ? <DataTableViewOptions table={table} /> : null}
              <ReportExportMenu
                reportId={reportId}
                title={title}
                period={periodLabel}
                description={description}
                columns={data?.columns ?? []}
                rows={data?.rows ?? []}
                totals={data?.totals}
                disabled={!data || (!data.rows?.length && !data.totals)}
              />
            </div>
          }
        >
          {mode === 'asOf' || mode === 'compareDates' ? (
            <DatePicker
              id={`${reportId}-asOf`}
              className="w-52"
              value={asOfDate}
              onChange={(v) => setAsOfDate(v || today())}
            />
          ) : (
            <DateRangePicker className="w-72" value={range} onChange={setRange} />
          )}
          {mode === 'compareDates' || mode === 'comparePeriods' ? (
            <span className="text-sm text-muted-foreground">compared with</span>
          ) : null}
          {mode === 'compareDates' ? (
            <DatePicker
              id={`${reportId}-compare`}
              className="w-52"
              value={compareDate}
              onChange={(v) => setCompareDate(v || today())}
            />
          ) : null}
          {mode === 'comparePeriods' ? (
            <DateRangePicker className="w-72" value={compareRange} onChange={setCompareRange} />
          ) : null}
          <Search
            placeholder="Search…"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            onClear={() => setSearch('')}
            className="w-full max-w-sm"
          />
          {ACCOUNT_REPORTS.has(reportId) ? (
            <div className="w-72">
              <Select
                name="Account"
                selectedValue={accountId}
                onChange={setAccountId}
                options={[
                  { value: '', label: 'All accounts' },
                  ...(reportId === 'money-in-out-detail' ? cashAccounts(accounts) : accounts).map((a) => ({
                    value: a.uuid,
                    label: accountLabel(a),
                  })),
                ]}
              />
            </div>
          ) : null}
        </ListToolbar>

        {data?.notes?.length ? (
          <p className="text-xs text-muted-foreground print:hidden">{data.notes.join(' ')}</p>
        ) : null}

        {isLoading ? (
          <TableSkeleton rows={10} columns={5} />
        ) : error ? (
          <ErrorState error={error} onRetry={() => refetch()} />
        ) : !data?.rows?.length ? (
          <div className="space-y-3">
            <ReportTotals
              totals={data?.totals}
              columns={data?.columns ?? []}
              className="rounded-[2px] border border-black/[0.08] bg-white p-4"
            />
            <EmptyState
              variant="plain"
              title={data?.notes?.length ? 'Nothing posted yet' : 'No rows'}
              description={
                data?.notes?.length
                  ? data.notes.join(' ')
                  : 'Nothing matched these filters. Pick another period, location, or organization scope and try again.'
              }
            />
          </div>
        ) : (
          <div
            data-report-print
            className="space-y-4 rounded-[2px] border border-black/[0.08] bg-white p-4 print:border-0 print:p-0"
          >
            <header className="border-b border-black/[0.08] pb-4">
              <DocumentSellerHeader label="" compact />
              <div className="mt-3 space-y-0.5">
                <h2 className="text-base font-medium text-foreground">{title}</h2>
                {description ? (
                  <p className="text-sm text-muted-foreground">{description}</p>
                ) : null}
                <p className="text-xs text-muted-foreground">
                  {periodLabel}
                </p>
              </div>
            </header>
            <ReportTotals totals={data.totals} columns={data.columns} />
            <DataTable
              columns={columns}
              data={data.rows}
              storageKey={`report-${reportId}-table`}
              withRowSelection={false}
              onTableChange={onTableChange}
              onRowClick={(row) => {
                const id = String(row.accountId ?? '');
                if (id) router.push(`/reports/view/account-activity?accountId=${id}`);
              }}
            />
          </div>
        )}
      </div>
    </ReportPageShell>
  );
}
