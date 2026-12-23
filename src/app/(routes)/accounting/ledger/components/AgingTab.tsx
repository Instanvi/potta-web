'use client';
import { useMemo, useState } from 'react';
import { ColumnDef } from '@tanstack/react-table';
import { DataTable, useDataTableHandle } from '@potta/components/ui/data-table';
import { ListActionsMenu } from '@/components/list-actions-menu';
import Search from '@potta/components/search';
import { DatePicker } from '@potta/components/ui/date-picker';
import { BooksBalanceBar } from '../../../_shared/BooksBalanceBar';
import { formatAmount, today } from '../../../_shared/format';
import { ErrorState, ListToolbar, StatCard } from '../../../_shared/states';
import { ExportButton } from '@/components/export-button';
import { useAgingReport } from '../hooks';
import { AgingRow, SubLedgerKind } from '../utils/api';
import SubLedgerSheet from './SubLedgerSheet';
import { InlineValueSkeleton, ValueSkeleton } from '@/components/skeletons/blocks';

const BUCKETS: { key: keyof AgingRow['aging']; label: string }[] = [
  { key: 'current', label: 'Current' },
  { key: 'days30', label: '1–30 days' },
  { key: 'days60', label: '31–60 days' },
  { key: 'days90', label: '61–90 days' },
  { key: 'over90', label: '90+ days' },
];

const Amount = ({ value, strong }: { value: unknown; strong?: boolean }) => (
  <div className={`w-full text-right tabular-nums${strong ? ' font-medium' : ''}`}>{formatAmount(value)}</div>
);

const AgingTab = ({ type }: { type: SubLedgerKind }) => {
  const [asOfDate, setAsOfDate] = useState(today());
  const [search, setSearch] = useState('');
  const [selected, setSelected] = useState<AgingRow | null>(null);
  const { data, isLoading, error, refetch } = useAgingReport(type, asOfDate);
  const rows = useMemo(() => {
    const q = search.trim().toLowerCase();
    const all = data ?? [];
    if (!q) return all;
    return all.filter((r) =>
      [r.referenceName, r.referenceId]
        .filter(Boolean)
        .some((v) => String(v).toLowerCase().includes(q)),
    );
  }, [data, search]);

  const totals = useMemo(() => {
    const t = { current: 0, days30: 0, days60: 0, days90: 0, over90: 0, balance: 0 };
    rows.forEach((r) => {
      BUCKETS.forEach((b) => (t[b.key] += Number(r.aging?.[b.key] ?? 0)));
      t.balance += Number(r.currentBalance ?? 0);
    });
    return t;
  }, [rows]);

  const partyLabel = type === 'AR' ? 'Customer' : 'Vendor';

  const { table, onTableChange } = useDataTableHandle<AgingRow>();
  const columns: ColumnDef<AgingRow>[] = [
    {
      id: 'party',
      header: partyLabel,
      accessorFn: (r) => r.referenceName || r.referenceId,
    },
    ...BUCKETS.map<ColumnDef<AgingRow>>((b) => ({
      id: b.key,
      header: () => <div className="w-full text-right">{b.label}</div>,
      accessorFn: (r) => Number(r.aging?.[b.key] ?? 0),
      cell: ({ row }) => <Amount value={row.original.aging?.[b.key]} />,
    })),
    {
      id: 'balance',
      header: () => <div className="w-full text-right">Balance</div>,
      accessorFn: (r) => Number(r.currentBalance ?? 0),
      cell: ({ row }) => <Amount value={row.original.currentBalance} strong />,
    },
  ];

  return (
    <div className="flex flex-col gap-4">
      <ListToolbar
        actions={
          <ListActionsMenu table={table}>
            <ExportButton
              asItem
              filename={`${type === 'AR' ? 'ar' : 'ap'}-aging`}
              rows={rows}
              columns={[
                {
                  key: 'party',
                  header: partyLabel,
                  value: (row) => row.referenceName || row.referenceId,
                },
                ...BUCKETS.map((b) => ({
                  key: b.key,
                  header: b.label,
                  value: (row: AgingRow) => formatAmount(row.aging?.[b.key]),
                })),
                {
                  key: 'balance',
                  header: 'Balance',
                  value: (row: AgingRow) => formatAmount(row.currentBalance),
                },
              ]}
            />
          </ListActionsMenu>
        }
      >
        <DatePicker
          id="agingAsOf"
          className="w-52"
          value={asOfDate}
          onChange={(value) => setAsOfDate(value || today())}
        />
        <Search
          placeholder={`Search ${partyLabel.toLowerCase()}…`}
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          onClear={() => setSearch('')}
          className="w-full max-w-sm"
        />
      </ListToolbar>

      <p className="text-sm text-muted-foreground">
        Balances as of {asOfDate}, by how long unpaid.
      </p>

      {error ? (
        <ErrorState error={error} onRetry={() => refetch()} />
      ) : (
        <>
          <div className="grid gap-4 sm:grid-cols-3">
            <StatCard
              label="Total outstanding"
              value={isLoading ? <ValueSkeleton /> : formatAmount(totals.balance)}
            />
            <StatCard label="Current" value={isLoading ? <ValueSkeleton /> : formatAmount(totals.current)} />
            <StatCard
              label="Over 90 days"
              value={isLoading ? <ValueSkeleton /> : formatAmount(totals.over90)}
              tone={totals.over90 > 0 ? 'destructive' : 'default'}
            />
          </div>
          <DataTable
            onTableChange={onTableChange}
            columns={columns}
            data={rows}
            isLoading={isLoading}
            emptyMessage={`No ${type === 'AR' ? 'receivables' : 'payables'}`}
            pageSize={20}
            pageSizeOptions={[10, 20, 50, 100]}
            onRowClick={setSelected}
            storageKey="aging-table"
          />
          <BooksBalanceBar
            items={BUCKETS.map((b) => ({
              label: b.label,
              value: isLoading ? <InlineValueSkeleton /> : formatAmount(totals[b.key]),
            }))}
            total={{
              label: 'Total balance',
              value: isLoading ? <InlineValueSkeleton className="h-5 w-24" /> : formatAmount(totals.balance),
            }}
          />
        </>
      )}

      <SubLedgerSheet type={type} row={selected} onClose={() => setSelected(null)} />
    </div>
  );
};

export default AgingTab;
