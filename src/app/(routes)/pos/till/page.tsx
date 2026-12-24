'use client';

import { useState } from 'react';
import type { ColumnDef } from '@tanstack/react-table';
import { Plus } from '@phosphor-icons/react';
import Button from '@potta/components/button';
import { DataTable } from '@potta/components/ui/data-table';
import { Can } from '@/components/auth/can';
import { useServerPagination } from '@/hooks/use-server-pagination';
import { formatMoney } from '@/lib/money';
import { cn } from '@/lib/utils';
import RootLayout from '../../layout';
import { formatDateTime, startOfMonth } from '../../_shared/format';
import { ErrorState, PageContainer, Panel, StatusBadge, Tabs } from '../../_shared/states';
import { CloseTillSheet, OpenTillSheet, TillReportSheet } from './_components/TillSheets';
import { useCurrentTills, useTillDifferences, useTillSessions, type CashierDifference, type TillSession, type TillStatus } from './_hooks';

const STATUS: Record<TillStatus, { label: string; tone: 'success' | 'warning' | 'neutral' }> = {
  OPEN: { label: 'Open', tone: 'neutral' },
  CLOSED: { label: 'Correct', tone: 'success' },
  TO_APPROVE: { label: 'To approve', tone: 'warning' },
  APPROVED: { label: 'Approved', tone: 'neutral' },
};

export default function TillPage() {
  return (
    <RootLayout>
      <PageContainer>
        <Can resource="Cashbook" action="view" fallback={<p className="text-sm text-muted-foreground">You do not have permission to see the tills.</p>}>
          <Tills />
        </Can>
      </PageContainer>
    </RootLayout>
  );
}

function Difference({ value }: { value: number }) {
  if (!value) return <>—</>;
  return (
    <span className={cn('tabular-nums', value < 0 ? 'text-destructive' : 'text-success')}>
      {value < 0 ? '−' : '+'}
      {formatMoney(Math.abs(value))}
    </span>
  );
}

function Tills() {
  const [view, setView] = useState<'sessions' | 'cashiers'>('sessions');
  const [status, setStatus] = useState<TillStatus | 'ALL'>('ALL');
  const { page, limit, tableProps } = useServerPagination({ pageSize: 20, resetOn: [status] });
  const sessions = useTillSessions({ page, limit, status: status === 'ALL' ? undefined : status });
  const current = useCurrentTills();
  const [opening, setOpening] = useState(false);
  const [closing, setClosing] = useState<TillSession | null>(null);
  const [shown, setShown] = useState<TillSession | null>(null);
  const rows = sessions.data?.data ?? [];

  const columns: ColumnDef<TillSession>[] = [
    { id: 'till', header: 'Till', cell: ({ row }) => row.original.cashAccount.name },
    {
      id: 'opened',
      header: 'Opened',
      cell: ({ row: { original: t } }) => (
        <span>
          {formatDateTime(t.openedAt)}
          <span className="block text-xs text-muted-foreground">{t.openedByName}</span>
        </span>
      ),
    },
    {
      id: 'closed',
      header: 'Closed',
      cell: ({ row: { original: t } }) =>
        t.closedAt ? (
          <span>
            {formatDateTime(t.closedAt)}
            <span className="block text-xs text-muted-foreground">{t.closedByName}</span>
          </span>
        ) : (
          '—'
        ),
    },
    { id: 'expected', header: 'Should hold', cell: ({ row }) => (row.original.closedAt ? formatMoney(row.original.expectedCash) : '—') },
    { id: 'counted', header: 'Counted', cell: ({ row }) => (row.original.closedAt ? formatMoney(row.original.countedCash) : '—') },
    { id: 'difference', header: 'Difference', cell: ({ row }) => <Difference value={Number(row.original.difference ?? 0)} /> },
    { accessorKey: 'status', header: 'Status', cell: ({ row }) => <StatusBadge tone={STATUS[row.original.status].tone}>{STATUS[row.original.status].label}</StatusBadge> },
  ];

  return (
    <div className="flex flex-col gap-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="text-base font-medium">Open now</h2>
        <Can resource="Cashbook" action="create">
          <Button text="Open a till" type="button" icon={<Plus className="h-4 w-4" />} onClick={() => setOpening(true)} />
        </Can>
      </div>
      {current.error ? (
        <ErrorState error={current.error} onRetry={() => void current.refetch()} />
      ) : current.data?.open.length ? (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {current.data.open.map((till) => (
            <Panel key={till.uuid} className="flex flex-col gap-4 p-4 sm:p-5">
              <div>
                <p className="font-medium">{till.cashAccount.name}</p>
                <p className="mt-1 text-sm text-muted-foreground">
                  Opened by {till.openedByName ?? 'someone'}, {formatDateTime(till.openedAt)}
                </p>
              </div>
              <p className="text-sm">
                Cash at opening <span className="font-medium tabular-nums">{formatMoney(till.openingCash)}</span>
              </p>
              <Can resource="Cashbook" action="create">
                <Button text="Count and close" type="button" theme="outline" color onClick={() => setClosing(till)} />
              </Can>
            </Panel>
          ))}
        </div>
      ) : (
        <p className="text-sm text-muted-foreground">{current.isLoading ? 'Loading…' : 'No till is open in this shop.'}</p>
      )}

      <Tabs
        className="mb-0 mt-3"
        tabs={[
          { id: 'sessions', label: 'All sessions' },
          { id: 'cashiers', label: 'By cashier' },
        ]}
        value={view}
        onChange={setView}
      />
      {view === 'cashiers' ? (
        <Cashiers />
      ) : (
        <>
          <Tabs<TillStatus | 'ALL'>
            variant="pills"
            tabs={[{ id: 'ALL', label: 'All' }, ...(['TO_APPROVE', 'CLOSED', 'APPROVED'] as const).map((id) => ({ id, label: STATUS[id].label }))]}
            value={status}
            onChange={setStatus}
          />
          {sessions.error ? (
            <ErrorState error={sessions.error} onRetry={() => void sessions.refetch()} />
          ) : (
            <DataTable
              columns={columns}
              data={rows}
              isLoading={sessions.isLoading}
              emptyMessage="No till sessions yet"
              onRowClick={setShown}
              pageSizeOptions={[20, 50, 100]}
              {...tableProps(sessions.data?.meta, rows.length)}
              storageKey="till-sessions-table"
            />
          )}
        </>
      )}

      <OpenTillSheet open={opening} tills={current.data} onClose={() => setOpening(false)} />
      <CloseTillSheet
        till={closing}
        onClose={() => setClosing(null)}
        onClosed={(till) => {
          setClosing(null);
          setShown(till);
        }}
      />
      <TillReportSheet key={shown?.uuid} till={shown} onClose={() => setShown(null)} />
    </div>
  );
}

/** Missing and extra cash per cashier, since the start of the month. */
function Cashiers() {
  const { data = [], isLoading, error, refetch } = useTillDifferences(startOfMonth());
  const columns: ColumnDef<CashierDifference>[] = [
    { accessorKey: 'cashier', header: 'Cashier' },
    { accessorKey: 'closings', header: 'Closings' },
    { accessorKey: 'wrong', header: 'With a difference' },
    { accessorKey: 'missing', header: 'Missing', cell: ({ row }) => <Difference value={-row.original.missing} /> },
    { accessorKey: 'extra', header: 'Extra', cell: ({ row }) => <Difference value={row.original.extra} /> },
  ];
  if (error) return <ErrorState error={error} onRetry={() => void refetch()} />;
  return (
    <>
      <p className="text-sm text-muted-foreground">This month, for this shop.</p>
      <DataTable columns={columns} data={data} isLoading={isLoading} emptyMessage="No till was closed this month" storageKey="till-cashiers-table" />
    </>
  );
}
