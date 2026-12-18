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
import { formatAmount, today, startOfMonth } from '../../_shared/format';
import { EmptyState, ErrorState, ListToolbar, LoadingState } from '../../_shared/states';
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

export function ReportRunner({
  reportId,
  title,
  description,
  mode = 'range',
}: {
  reportId: string;
  title: string;
  description?: string;
  mode?: 'range' | 'asOf' | 'compare';
}) {
  const [range, setRange] = useState<{ from?: string; to?: string }>({
    from: startOfMonth(),
    to: today(),
  });
  const [asOfDate, setAsOfDate] = useState(today());
  const [compareEnd, setCompareEnd] = useState(startOfMonth());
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
    const scope = loadReportScope();
    if (mode === 'asOf') return { asOfDate, search: search || undefined, scope, accountId: accountId || undefined };
    if (mode === 'compare') {
      return {
        asOfDate,
        compareEnd,
        startDate: range.from,
        endDate: range.to,
        search: search || undefined,
        scope,
        accountId: accountId || undefined,
      };
    }
    return {
      startDate: range.from,
      endDate: range.to,
      asOfDate: range.to || today(),
      search: search || undefined,
      scope,
      accountId: accountId || undefined,
    };
  }, [mode, asOfDate, compareEnd, range, search, accountId]);

  const { data, isLoading, error, refetch } = useReportRun(reportId, params);

  const periodLabel =
    mode === 'asOf' || mode === 'compare'
      ? `As of ${asOfDate}`
      : `Period ${range.from ?? '—'} – ${range.to ?? '—'}`;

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
          {mode === 'asOf' || mode === 'compare' ? (
            <DatePicker
              id={`${reportId}-asOf`}
              className="w-52"
              value={asOfDate}
              onChange={(v) => setAsOfDate(v || today())}
            />
          ) : (
            <DateRangePicker
              className="w-72"
              value={range}
              onChange={setRange}
            />
          )}
          {mode === 'compare' && (
            <DatePicker
              id={`${reportId}-compare`}
              className="w-52"
              value={compareEnd}
              onChange={(v) => setCompareEnd(v || startOfMonth())}
            />
          )}
          <Search
            placeholder="Search…"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            onClear={() => setSearch('')}
            className="w-full max-w-sm"
          />
          {ACCOUNT_REPORTS.has(reportId) ? (
            <select
              className="h-10 rounded border px-3 text-sm"
              value={accountId}
              onChange={(e) => setAccountId(e.target.value)}
            >
              <option value="">All accounts</option>
              {(reportId === 'money-in-out-detail' ? cashAccounts(accounts) : accounts).map((a) => (
                <option key={a.uuid} value={a.uuid}>{accountLabel(a)}</option>
              ))}
            </select>
          ) : null}
        </ListToolbar>

        {data?.notes?.length ? (
          <p className="text-xs text-muted-foreground print:hidden">{data.notes.join(' ')}</p>
        ) : null}

        {isLoading ? (
          <LoadingState label="Running report…" />
        ) : error ? (
          <ErrorState error={error} onRetry={() => refetch()} />
        ) : !data?.rows?.length ? (
          <div className="space-y-3">
            {data?.totals && Object.keys(data.totals).length > 0 ? (
              <div className="flex flex-wrap gap-4 rounded-[2px] border border-black/[0.08] bg-white p-4 text-sm">
                {Object.entries(data.totals).map(([k, v]) => (
                  <div key={k}>
                    <span className="text-muted-foreground">{k}: </span>
                    <span className="font-medium tabular-nums">{formatAmount(v)}</span>
                  </div>
                ))}
              </div>
            ) : null}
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
                  {mode === 'asOf' || mode === 'compare'
                    ? `As of ${asOfDate}`
                    : `Period ${range.from ?? '—'} – ${range.to ?? '—'}`}
                </p>
              </div>
            </header>
            {data.totals && Object.keys(data.totals).length > 0 && (
              <div className="flex flex-wrap gap-4 text-sm">
                {Object.entries(data.totals).map(([k, v]) => (
                  <div key={k}>
                    <span className="text-muted-foreground">{k}: </span>
                    <span className="font-medium tabular-nums">{formatAmount(v)}</span>
                  </div>
                ))}
              </div>
            )}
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
