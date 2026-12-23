'use client';

import { useMemo, useState } from 'react';
import Link from 'next/link';
import type { ColumnDef } from '@tanstack/react-table';
import RootLayout from '@/app/(routes)/layout';
import { EntityOverview, formatXaf, useOverviewPeriod } from '@/app/(routes)/_shared/EntityOverview';
import { formatDate } from '@/app/(routes)/_shared/format';
import { ErrorState, ListToolbar, PageContainer, StatusBadge } from '@/app/(routes)/_shared/states';
import { type SummaryBucket, useEntitySummary } from '@/app/(routes)/_shared/useEntitySummary';
import { formatMoney } from '@/app/(routes)/account_payables/utils/format';
import { Can, useCan } from '@/components/auth/can';
import { ExportButton } from '@/components/export-button';
import { ListActionsMenu } from '@/components/list-actions-menu';
import { RowActionMenu } from '@/components/row-action-menu';
import Search from '@/components/search';
import { Button } from '@/components/shadcn/button';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/shadcn/select';
import ConfirmDialog from '@/components/shared/ConfirmDialog';
import { DataTable, useDataTableHandle } from '@/components/ui/data-table';
import { useDebouncedValue } from '@/hooks/use-debounced-value';
import { useServerPagination } from '@/hooks/use-server-pagination';
import { fetchAllPages } from '@/lib/fetch-all-pages';
import { FIELD_INPUT } from '@/lib/field-styles';
import { cn } from '@/lib/utils';
import { ExpenseSheet } from './_components/ExpenseSheet';
import { PayExpenseSheet } from './_components/PayExpenseSheet';
import { useDeleteExpense, useExpenses, useReverseExpense, useWaitingFromExpenseApp } from './_hooks';
import { expensesApi } from './_utils/api';
import { canPay, EXPENSE_STATUS, type Expense } from './_utils/types';

type Open = { kind: 'edit'; expense?: Expense } | { kind: 'pay' | 'reverse' | 'delete'; expense: Expense } | null;

const signed = (e: Expense) => formatMoney(e.type === 'credit' ? -Number(e.amount) : e.amount, e.currency);

export default function ExpensesPage() {
  const { canAccess } = useCan();
  const [open, setOpen] = useState<Open>(null);
  const [search, setSearch] = useState('');
  const [status, setStatus] = useState('all');
  const term = useDebouncedValue(search.trim(), 300);
  const period = useOverviewPeriod('all');
  const summary = useEntitySummary<Record<'total' | 'posted' | 'unpaid' | 'reversed', SummaryBucket>>(
    '/expense/transactions/summary',
    period.range,
  );
  const { page, limit, tableProps } = useServerPagination({ pageSize: 20, resetOn: [term, status] });
  const filter = { search: term, status: status === 'all' ? undefined : status };
  const list = useExpenses({ page, limit, ...filter });
  const rows = list.data?.data ?? [];
  const waiting = useWaitingFromExpenseApp(canAccess('JournalEntries', 'view-all')).data ?? 0;
  const { table, onTableChange } = useDataTableHandle<Expense>();
  const reverse = useReverseExpense();
  const remove = useDeleteExpense();
  const close = () => setOpen(null);

  const mayEdit = canAccess('Bill', 'update');
  const mayPay = canAccess('Bill', 'pay');
  const mayDelete = canAccess('Bill', 'remove');
  const editable = (e: Expense) => mayEdit && e.status !== 'reversed';

  const columns = useMemo<ColumnDef<Expense>[]>(
    () => [
      { accessorKey: 'date', header: 'Date', cell: ({ row }) => (row.original.date ? formatDate(row.original.date) : '—') },
      {
        accessorKey: 'merchant',
        header: 'Paid to',
        cell: ({ row: { original: e } }) => (
          <div className="max-w-[260px]">
            <p className="truncate">{e.merchant || e.description}</p>
            {e.merchant && e.description !== e.merchant ? (
              <p className="truncate text-xs text-muted-foreground">{e.description}</p>
            ) : null}
          </div>
        ),
      },
      { accessorKey: 'category', header: 'Category', cell: ({ row }) => row.original.category || '—' },
      { accessorKey: 'reference', header: 'Reference', cell: ({ row }) => row.original.reference || '—' },
      {
        accessorKey: 'amount',
        header: 'Amount',
        cell: ({ row }) => <span className="tabular-nums">{signed(row.original)}</span>,
      },
      {
        accessorKey: 'status',
        header: 'Status',
        cell: ({ row }) => {
          const s = EXPENSE_STATUS[row.original.status] ?? { label: row.original.status, tone: 'neutral' as const };
          return <StatusBadge tone={s.tone}>{s.label}</StatusBadge>;
        },
      },
      {
        id: 'actions',
        header: '',
        enableHiding: false,
        enableSorting: false,
        cell: ({ row: { original: expense } }) => (
          <RowActionMenu
            label="Expense actions"
            items={[
              ...(mayPay && canPay(expense)
                ? [{ label: 'Pay', icon: <i className="ri-bank-card-line mr-2" />, onSelect: () => setOpen({ kind: 'pay', expense }) }]
                : []),
              ...(editable(expense)
                ? [
                    { label: 'Edit', icon: <i className="ri-pencil-line mr-2" />, onSelect: () => setOpen({ kind: 'edit', expense }) },
                    ...(expense.status === 'posted' || expense.status === 'unpaid'
                      ? [
                          {
                            label: 'Reverse',
                            icon: <i className="ri-arrow-go-back-line mr-2" />,
                            onSelect: () => setOpen({ kind: 'reverse', expense }),
                          },
                        ]
                      : []),
                  ]
                : []),
              ...(mayDelete
                ? [
                    {
                      label: 'Delete',
                      icon: <i className="ri-delete-bin-line mr-2" />,
                      destructive: true,
                      onSelect: () => setOpen({ kind: 'delete', expense }),
                    },
                  ]
                : []),
            ]}
          />
        ),
      },
    ],
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [mayEdit, mayPay, mayDelete],
  );

  const stat = (key: 'total' | 'posted' | 'unpaid' | 'reversed', label: string, tone?: 'success' | 'destructive') => ({
    label,
    value: formatXaf(summary.data?.[key]?.amount),
    hint: `${summary.data?.[key]?.count ?? 0} ${summary.data?.[key]?.count === 1 ? 'expense' : 'expenses'}`,
    tone,
  });

  return (
    <RootLayout>
      <PageContainer className="flex flex-col gap-4">
        <EntityOverview
          title="Expenses overview"
          variant="banner"
          period={period}
          isLoading={summary.isLoading}
          stats={[
            stat('total', 'Total expenses'),
            stat('posted', 'Paid', 'success'),
            stat('unpaid', 'To pay', summary.data?.unpaid?.count ? 'destructive' : undefined),
            stat('reversed', 'Reversed'),
          ]}
        />
        {waiting > 0 ? (
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-md bg-brand-subtle px-4 py-3 text-sm">
            <span>
              {waiting} {waiting === 1 ? 'payment' : 'payments'} from the expense app{' '}
              {waiting === 1 ? 'is' : 'are'} waiting to be added to your books.
            </span>
            <Link href="/accounting/integration-transactions" className="font-medium text-primary hover:underline">
              Review
            </Link>
          </div>
        ) : null}
        <ListToolbar
          actions={
            <>
              <ListActionsMenu table={table}>
                <ExportButton
                  asItem
                  filename="expenses"
                  rows={rows}
                  columns={[
                    { key: 'date', header: 'Date', value: (e: Expense) => e.date?.slice(0, 10) ?? '' },
                    { key: 'merchant', header: 'Paid to', value: (e: Expense) => e.merchant ?? '' },
                    { key: 'description', header: 'Description' },
                    { key: 'category', header: 'Category', value: (e: Expense) => e.category ?? '' },
                    { key: 'reference', header: 'Reference', value: (e: Expense) => e.reference ?? '' },
                    { key: 'amount', header: 'Amount', value: (e: Expense) => String(e.type === 'credit' ? -Number(e.amount) : e.amount) },
                    { key: 'status', header: 'Status', value: (e: Expense) => EXPENSE_STATUS[e.status]?.label ?? e.status },
                  ]}
                  fetchAllRows={() => fetchAllPages<Expense>(async (p, l) => {
                      const { data, meta } = await expensesApi.list({ page: p, limit: l, ...filter });
                      return { data, meta: meta ?? undefined };
                    })}
                />
              </ListActionsMenu>
              <Can resource="Bill" action="create">
                <Button type="button" onClick={() => setOpen({ kind: 'edit' })}>
                  <i className="ri-add-line" />
                  New expense
                </Button>
              </Can>
            </>
          }
        >
          <Search
            placeholder="Search expenses"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            onClear={() => setSearch('')}
            className="w-full sm:max-w-xs"
          />
          <Select value={status} onValueChange={setStatus}>
            <SelectTrigger aria-label="Status" className={cn(FIELD_INPUT, 'w-[160px]')}>
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All statuses</SelectItem>
              <SelectItem value="unpaid">To pay</SelectItem>
              <SelectItem value="posted">Paid</SelectItem>
              <SelectItem value="reversed">Reversed</SelectItem>
            </SelectContent>
          </Select>
        </ListToolbar>

        {list.error ? (
          <ErrorState error={list.error} onRetry={() => void list.refetch()} />
        ) : (
          <DataTable
            columns={columns}
            data={rows}
            isLoading={list.isLoading}
            emptyMessage={term || filter.status ? 'No matching expenses' : 'No expenses yet'}
            storageKey="expenses-table"
            onTableChange={onTableChange}
            onRowClick={(expense) => editable(expense) && setOpen({ kind: 'edit', expense })}
            {...tableProps(list.data?.meta, rows.length)}
          />
        )}
      </PageContainer>

      {open?.kind === 'edit' ? <ExpenseSheet key={open.expense?.uuid ?? 'new'} expense={open.expense} onClose={close} /> : null}
      {open?.kind === 'pay' ? <PayExpenseSheet key={open.expense.uuid} expense={open.expense} onClose={close} /> : null}
      <ConfirmDialog
        open={open?.kind === 'reverse'}
        onOpenChange={(o) => !o && close()}
        title="Reverse this expense?"
        description="Its entries are undone in the books. The expense stays in the list as reversed and cannot be changed after."
        confirmText="Reverse"
        isLoading={reverse.isPending}
        onConfirm={() => open?.kind === 'reverse' && reverse.mutate(open.expense.uuid, { onSuccess: close })}
      />
      <ConfirmDialog
        open={open?.kind === 'delete'}
        onOpenChange={(o) => !o && close()}
        title="Delete this expense?"
        description="It leaves the list, and its entries are undone in the books."
        confirmText="Delete"
        isLoading={remove.isPending}
        onConfirm={() => open?.kind === 'delete' && remove.mutate(open.expense.uuid, { onSuccess: close })}
      />
    </RootLayout>
  );
}
