'use client';
import { useMemo, useState } from 'react';
import { ColumnDef } from '@tanstack/react-table';
import { Pencil, Plus, Trash2 } from 'lucide-react';
import { DataTable } from '@potta/components/ui/data-table';
import { useServerPagination } from '@/hooks/use-server-pagination';
import Button from '@potta/components/button';
import Input from '@potta/components/input';
import { DateRangePicker } from '@potta/components/ui/date-picker';
import Select from '@potta/components/select';
import { Can, useCan } from '@/components/auth/can';
import ConfirmModal from '../../../_shared/ConfirmModal';
import { BooksBalanceBar } from '../../../_shared/BooksBalanceBar';
import { formatAmount, formatDate, startOfMonth, today } from '../../../_shared/format';
import { ErrorState, StatCard, StatusBadge } from '../../../_shared/states';
import { ExportButton } from '@/components/export-button';
import { ListActionsMenu } from '@/components/list-actions-menu';
import { RowActionMenu } from '@/components/row-action-menu';
import { useCashAccounts, useCashbookEntries, useDeleteCashbookEntry } from '../hooks';
import { CashbookDirection, CashbookEntry, CashbookFilter } from '../utils/types';
import CashbookEntrySheet from './CashbookEntrySheet';
import { InlineValueSkeleton, ValueSkeleton } from '@/components/skeletons/blocks';

const CashbookTable = () => {
  const { canAccess } = useCan();
  const [startDate, setStartDate] = useState(startOfMonth());
  const [endDate, setEndDate] = useState(today());
  const [direction, setDirection] = useState<'' | CashbookDirection>('');
  const [cashAccountId, setCashAccountId] = useState('');
  const [reference, setReference] = useState('');

  const { page, limit, tableProps } = useServerPagination({
    pageSize: 20,
    resetOn: [startDate, endDate, direction, cashAccountId, reference],
  });

  const filter: CashbookFilter = {
    page,
    limit,
    sortBy: 'transactionDate:DESC',
    startDate: startDate || undefined,
    endDate: endDate ? `${endDate}T23:59:59.999Z` : undefined,
    direction: direction || undefined,
    cashAccountId: cashAccountId || undefined,
    reference: reference.trim() || undefined,
  };
  const { data, isLoading, error, refetch } = useCashbookEntries(filter);
  const { data: cashAccounts = [] } = useCashAccounts();
  const deleteMutation = useDeleteCashbookEntry();

  const [sheetOpen, setSheetOpen] = useState(false);
  const [editing, setEditing] = useState<CashbookEntry | null>(null);
  const [toDelete, setToDelete] = useState<CashbookEntry | null>(null);

  const rows = data?.data ?? [];
  const totals = useMemo(
    () =>
      rows.reduce(
        (acc, r) => {
          const amount = Number(r.amount ?? 0);
          if (r.direction === 'IN') acc.in += amount;
          else acc.out += amount;
          return acc;
        },
        { in: 0, out: 0 }
      ),
    [rows]
  );

  const columns: ColumnDef<CashbookEntry>[] = [
    {
      accessorKey: 'transactionDate',
      header: 'Date',
      cell: ({ row }) => formatDate(row.original.transactionDate),
    },
    {
      accessorKey: 'direction',
      header: 'Direction',
      cell: ({ row }) => (
        <StatusBadge tone={row.original.direction === 'IN' ? 'success' : 'warning'}>
          {row.original.direction === 'IN' ? 'In' : 'Out'}
        </StatusBadge>
      ),
    },
    { accessorKey: 'entryType', header: 'Type' },
    {
      id: 'account',
      header: 'Account',
      cell: ({ row }) =>
        row.original.cashAccount
          ? `${row.original.cashAccount.code} · ${row.original.cashAccount.name}`
          : '—',
    },
    {
      accessorKey: 'counterparty',
      header: 'Counterparty',
      cell: ({ row }) => row.original.counterparty || '—',
    },
    {
      accessorKey: 'narration',
      header: 'Narration',
      cell: ({ row }) => (
        <span className="line-clamp-1 max-w-[240px]">{row.original.narration || '—'}</span>
      ),
    },
    {
      accessorKey: 'reference',
      header: 'Reference',
      cell: ({ row }) => row.original.reference || '—',
    },
    {
      accessorKey: 'amount',
      header: 'Amount',
      cell: ({ row }) => (
        <span className={`tabular-nums ${row.original.direction === 'IN' ? 'text-success' : 'text-destructive'}`}>
          {row.original.direction === 'IN' ? '+' : '−'}
          {formatAmount(row.original.amount, row.original.currency)}
        </span>
      ),
    },
    {
      id: 'actions',
      enableHiding: false,
      header: '',
      cell: ({ row }) => (
        <RowActionMenu
          label="Cashbook actions"
          items={[
            ...(canAccess('Cashbook', 'update')
              ? [{
                  label: 'Edit',
                  icon: <Pencil className="mr-2 h-4 w-4" />,
                  onSelect: () => {
                    setEditing(row.original);
                    setSheetOpen(true);
                  },
                }]
              : []),
            ...(canAccess('Cashbook', 'remove')
              ? [{
                  label: 'Delete',
                  icon: <Trash2 className="mr-2 h-4 w-4" />,
                  destructive: true,
                  onSelect: () => setToDelete(row.original),
                }]
              : []),
          ]}
        />
      ),
    },
  ];

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div className="flex flex-wrap items-end gap-3">
          <DateRangePicker
            id="cashbookPeriod"
            label="Period"
            className="w-72"
            clearable
            value={{ from: startDate, to: endDate }}
            onChange={({ from, to }) => {
              setStartDate(from ?? '');
              setEndDate(to ?? '');
            }}
          />
          <div className="w-40">
            <Select
              label="Direction"
              options={[
                { value: '', label: 'All' },
                { value: 'IN', label: 'Money in' },
                { value: 'OUT', label: 'Money out' },
              ]}
              selectedValue={direction}
              onChange={(v: '' | CashbookDirection) => setDirection(v)}
              bg="bg-white"
            />
          </div>
          <div className="w-56">
            <Select
              label="Account"
              options={[
                { value: '', label: 'All accounts' },
                ...cashAccounts.map((a) => ({ value: a.uuid, label: `${a.code} · ${a.name}` })),
              ]}
              selectedValue={cashAccountId}
              onChange={(v: string) => setCashAccountId(v)}
              bg="bg-white"
            />
          </div>
          <div className="w-44">
            <Input
              type="text"
              name="reference"
              label="Reference"
              placeholder="Exact reference"
              value={reference}
              onchange={(e) => setReference(e.target.value)}
            />
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-3">
          <ListActionsMenu>
          <ExportButton
            asItem
            filename="cashbook"
            rows={rows}
            columns={[
              {
                key: 'transactionDate',
                header: 'Date',
                value: (row) => formatDate(row.transactionDate),
              },
              {
                key: 'direction',
                header: 'Direction',
                value: (row) => (row.direction === 'IN' ? 'In' : 'Out'),
              },
              { key: 'entryType', header: 'Type' },
              {
                key: 'account',
                header: 'Account',
                value: (row) =>
                  row.cashAccount
                    ? `${row.cashAccount.code} · ${row.cashAccount.name}`
                    : '',
              },
              {
                key: 'counterparty',
                header: 'Counterparty',
                value: (row) => row.counterparty || '',
              },
              {
                key: 'narration',
                header: 'Narration',
                value: (row) => row.narration || '',
              },
              {
                key: 'reference',
                header: 'Reference',
                value: (row) => row.reference || '',
              },
              {
                key: 'amount',
                header: 'Amount',
                value: (row) =>
                  `${row.direction === 'IN' ? '+' : '−'}${formatAmount(row.amount, row.currency)}`,
              },
            ]}
          />
          </ListActionsMenu>
          <Can resource="Cashbook" action="create">
            <Button
              text="New entry"
              type="button"
              icon={<Plus className="h-4 w-4" />}
              onClick={() => {
                setEditing(null);
                setSheetOpen(true);
              }}
            />
          </Can>
        </div>
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <StatCard label="Money in (this page)" value={isLoading ? <ValueSkeleton /> : formatAmount(totals.in)} tone="success" />
        <StatCard
          label="Money out (this page)"
          value={isLoading ? <ValueSkeleton /> : formatAmount(totals.out)}
          tone={totals.out > 0 ? 'destructive' : 'default'}
        />
      </div>
      <BooksBalanceBar
        items={[
          { label: 'Money in', value: isLoading ? <InlineValueSkeleton /> : formatAmount(totals.in) },
          { label: 'Money out', value: isLoading ? <InlineValueSkeleton /> : formatAmount(totals.out) },
        ]}
        total={{
          label: 'Net',
          value: isLoading ? <InlineValueSkeleton className="h-5 w-24" /> : formatAmount(totals.in - totals.out),
        }}
      />

      {error ? (
        <ErrorState error={error} onRetry={() => refetch()} />
      ) : (
        <DataTable
          columns={columns}
          data={rows}
          isLoading={isLoading}
          emptyMessage="No cashbook entries"
          pageSizeOptions={[20, 50, 100]}
          {...tableProps(data?.meta, rows.length)}
          storageKey="cashbook-table"
        />
      )}

      <CashbookEntrySheet
        open={sheetOpen}
        entry={editing}
        onClose={() => {
          setSheetOpen(false);
          setEditing(null);
        }}
      />
      <ConfirmModal
        open={!!toDelete}
        title="Delete cashbook entry?"
        message="The entry is removed and a reversing journal entry is posted. Continue?"
        confirmText="Delete"
        danger
        isLoading={deleteMutation.isPending}
        onClose={() => setToDelete(null)}
        onConfirm={() =>
          toDelete &&
          deleteMutation.mutate(toDelete.uuid, { onSuccess: () => setToDelete(null) })
        }
      />
    </div>
  );
};

export default CashbookTable;
