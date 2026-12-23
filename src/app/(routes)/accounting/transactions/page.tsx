'use client';

import { useMemo, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { toast } from 'sonner';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import type { ColumnDef } from '@tanstack/react-table';
import axios from 'config/axios.config';
import RootLayout from '../../layout';
import {
  ErrorState,
  ListToolbar,
  PageContainer,
  StatusBadge,
} from '../../_shared/states';
import { apiErrorMessage, formatAmount, today } from '../../_shared/format';
import Button from '@potta/components/button';
import Input from '@potta/components/input';
import SearchSelect, {
  type Option as SelectOption,
} from '@potta/components/search-select';
import DynamicFilter from '@potta/components/dynamic-filter';
import { DataTable, useDataTableHandle } from '@potta/components/ui/data-table';
import {
  DateRangePicker,
  type DateRangeValue,
} from '@potta/components/ui/date-picker';
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
} from '@potta/components/ui/sheet';
import {
  ListActionsMenu,
  ListActionItem,
} from '@/components/list-actions-menu';
import {
  useServerPagination,
  type ListMeta,
} from '@/hooks/use-server-pagination';
import { useDebouncedValue } from '@/hooks/use-debounced-value';
import { LocationScopeSelect } from '@/components/shared/LocationScopeSelect';
import type { ReportScopeMode } from '@/lib/reports-catalog';
import { exportRows } from '@/lib/export-file';
import { accountLabel, loadChartAccounts } from '@/lib/chart-accounts';
import useGetAllCustomers from '@potta/app/(routes)/customers/hooks/useGetAllCustomers';
import useGetAllVendors from '@potta/app/(routes)/vendors/hooks/useGetAllVendors';

type TxnRow = {
  uuid: string;
  transactionId?: string;
  date: string;
  description: string;
  amount: number;
  debitAccountId: string | null;
  creditAccountId: string | null;
  debitAccount: string | null;
  creditAccount: string | null;
  journalEntryId?: string;
  status: string;
  transactionType?: string;
};

type Option = { value: string; label: string };
const asOption = (o: SelectOption | null): Option | null =>
  o ? { value: String(o.value), label: o.label } : null;

const STATUS_TONE: Record<
  string,
  'success' | 'warning' | 'danger' | 'neutral'
> = {
  COMPLETED: 'success',
  POSTED: 'success',
  PENDING: 'warning',
  FAILED: 'danger',
  REVERSED: 'neutral',
};

const humanize = (value?: string) =>
  value
    ? value
        .toLowerCase()
        .replace(/_/g, ' ')
        .replace(/^\w/, (c) => c.toUpperCase())
    : '—';

const EMPTY_FORM = {
  transactionDate: today(),
  amount: '',
  description: '',
  debit: null as Option | null,
  credit: null as Option | null,
  customer: null as Option | null,
  vendor: null as Option | null,
};

function RecordTransactionSheet({
  open,
  onClose,
}: {
  open: boolean;
  onClose: () => void;
}) {
  const queryClient = useQueryClient();
  const [form, setForm] = useState(() => ({
    ...EMPTY_FORM,
    transactionDate: today(),
  }));
  const chart = useQuery({
    queryKey: ['chart-accounts'],
    queryFn: loadChartAccounts,
    enabled: open,
  });
  const customers = useGetAllCustomers({ page: 1, limit: 100 });
  const vendors = useGetAllVendors({ page: 1, limit: 100 });

  const accountOptions = useMemo<Option[]>(
    () =>
      (chart.data ?? []).map((a) => ({
        value: a.uuid,
        label: accountLabel(a),
      })),
    [chart.data]
  );
  const customerOptions = useMemo<Option[]>(
    () =>
      (customers.data?.data ?? []).map((c) => ({
        value: c.uuid,
        label:
          `${c.firstName ?? ''} ${c.lastName ?? ''}`.trim() ||
          c.customerId ||
          c.uuid,
      })),
    [customers.data]
  );
  const vendorOptions = useMemo<Option[]>(
    () =>
      (vendors.data?.data ?? []).map((v) => ({ value: v.uuid, label: v.name })),
    [vendors.data]
  );

  const save = useMutation({
    mutationFn: () =>
      axios.post('/accounting/transactions', {
        transactionDate: form.transactionDate,
        amount: Number(form.amount),
        description: form.description.trim() || 'Recorded transaction',
        debitAccountId: form.debit?.value,
        creditAccountId: form.credit?.value,
        customerId: form.customer?.value || undefined,
        vendorId: form.vendor?.value || undefined,
      }),
    onSuccess: () => {
      toast.success('Transaction posted to the ledger');
      void queryClient.invalidateQueries({
        queryKey: ['recorded-transactions'],
      });
      onClose();
    },
    onError: (e) =>
      toast.error(apiErrorMessage(e, 'Could not record transaction')),
  });

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.debit || !form.credit)
      return void toast.error('Choose the debit and credit accounts');
    if (form.debit.value === form.credit.value)
      return void toast.error('Debit and credit accounts must differ');
    if (!(Number(form.amount) > 0))
      return void toast.error('Enter an amount greater than zero');
    save.mutate();
  };

  return (
    <Sheet open={open} onOpenChange={(value) => !value && onClose()}>
      <SheetContent
        side="right"
        className="w-full overflow-y-auto rounded-none sm:max-w-lg"
      >
        <SheetHeader>
          <SheetTitle>Record transaction</SheetTitle>
        </SheetHeader>
        <form onSubmit={submit} className="mt-6 space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <Input
              type="date"
              name="transactionDate"
              label="Date"
              required
              value={form.transactionDate}
              onchange={(e) =>
                setForm({ ...form, transactionDate: e.target.value })
              }
            />
            <Input
              type="number"
              name="amount"
              label="Amount (XAF)"
              required
              min={0}
              value={form.amount}
              onchange={(e) => setForm({ ...form, amount: e.target.value })}
            />
          </div>
          <Input
            type="text"
            name="description"
            label="Description"
            placeholder="What was this for?"
            value={form.description}
            onchange={(e) => setForm({ ...form, description: e.target.value })}
          />
          <SearchSelect
            label="Debit account (money goes to)"
            required
            options={accountOptions}
            value={form.debit}
            onChange={(o) => setForm({ ...form, debit: asOption(o) })}
            placeholder={
              chart.isLoading ? 'Loading accounts…' : 'Search accounts'
            }
            isClearable
          />
          <SearchSelect
            label="Credit account (money comes from)"
            required
            options={accountOptions}
            value={form.credit}
            onChange={(o) => setForm({ ...form, credit: asOption(o) })}
            placeholder={
              chart.isLoading ? 'Loading accounts…' : 'Search accounts'
            }
            isClearable
          />
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <SearchSelect
              label="Customer (optional)"
              options={customerOptions}
              value={form.customer}
              onChange={(o) => setForm({ ...form, customer: asOption(o) })}
              isClearable
            />
            <SearchSelect
              label="Vendor (optional)"
              options={vendorOptions}
              value={form.vendor}
              onChange={(o) => setForm({ ...form, vendor: asOption(o) })}
              isClearable
            />
          </div>
          <p className="text-xs text-muted-foreground">
            A customer posts to their receivable sub-ledger, a vendor to their
            payable sub-ledger.
          </p>
          <div className="flex justify-end gap-2 pt-2">
            <Button
              text="Cancel"
              type="button"
              theme="gray"
              color
              onClick={onClose}
            />
            <Button
              text="Post transaction"
              type="submit"
              isLoading={save.isPending}
              disabled={save.isPending}
            />
          </div>
        </form>
      </SheetContent>
    </Sheet>
  );
}

export default function TransactionsPage() {
  const router = useRouter();
  const [creating, setCreating] = useState(false);
  const [sheetKey, setSheetKey] = useState(0);
  const [search, setSearch] = useState('');
  const [range, setRange] = useState<DateRangeValue>({});
  const [scope, setScope] = useState<ReportScopeMode>('branch');
  const debouncedSearch = useDebouncedValue(search.trim(), 300);
  const from = range.from || undefined;
  const to = range.from ? range.to || range.from : undefined;
  const { page, limit, tableProps } = useServerPagination({
    pageSize: 20,
    resetOn: [debouncedSearch, from, to, scope],
  });

  const list = useQuery({
    queryKey: ['recorded-transactions', page, limit, debouncedSearch, from, to, scope],
    queryFn: async () => {
      const res = await axios.get<{ data: TxnRow[]; meta: ListMeta }>(
        '/accounting/transactions',
        {
          params: {
            page,
            limit,
            search: debouncedSearch || undefined,
            from,
            to,
            scope: scope === 'organization' ? scope : undefined,
          },
        }
      );
      return res.data;
    },
  });
  const rows = list.data?.data ?? [];
  const { table, onTableChange } = useDataTableHandle<TxnRow>();

  const accountLink = (id: string | null, label: string | null) =>
    !id ? (
      <span className="text-muted-foreground">—</span>
    ) : (
      <Link
        href={`/reports/view/account-activity?accountId=${id}`}
        onClick={(e) => e.stopPropagation()}
        className="text-primary hover:underline"
      >
        {label}
      </Link>
    );

  const columns: ColumnDef<TxnRow>[] = [
    {
      accessorKey: 'date',
      header: 'Date',
      cell: ({ row: { original } }) =>
        new Date(original.date).toLocaleDateString(),
    },
    {
      accessorKey: 'description',
      header: 'Description',
      cell: ({ row: { original } }) => (
        <div className="max-w-[18rem] truncate" title={original.description}>
          {original.description || '—'}
        </div>
      ),
    },
    {
      accessorKey: 'transactionType',
      header: 'Type',
      cell: ({ row: { original } }) => humanize(original.transactionType),
    },
    {
      accessorKey: 'debitAccount',
      header: 'Debit',
      cell: ({ row: { original } }) =>
        accountLink(original.debitAccountId, original.debitAccount),
    },
    {
      accessorKey: 'creditAccount',
      header: 'Credit',
      cell: ({ row: { original } }) =>
        accountLink(original.creditAccountId, original.creditAccount),
    },
    {
      accessorKey: 'amount',
      header: 'Amount',
      cell: ({ row: { original } }) => (
        <span className="tabular-nums">
          XAF {formatAmount(original.amount)}
        </span>
      ),
    },
    {
      accessorKey: 'status',
      header: 'Status',
      cell: ({ row: { original } }) => (
        <StatusBadge tone={STATUS_TONE[original.status] ?? 'neutral'}>
          {humanize(original.status)}
        </StatusBadge>
      ),
    },
  ];

  return (
    <RootLayout>
      <PageContainer className="flex min-h-0 flex-col gap-4">
        <ListToolbar
          actions={
            <>
              <ListActionsMenu table={table}>
                <ListActionItem
                  label="Export"
                  icon={<i className="ri-upload-2-line mr-2" />}
                  disabled={!rows.length}
                  onSelect={() =>
                    void exportRows({
                      filename: 'transactions',
                      rows,
                      columns: [
                        {
                          key: 'date',
                          header: 'Date',
                          value: (r) => new Date(r.date).toLocaleDateString(),
                        },
                        { key: 'description', header: 'Description' },
                        {
                          key: 'transactionType',
                          header: 'Type',
                          value: (r) => humanize(r.transactionType),
                        },
                        { key: 'debitAccount', header: 'Debit account' },
                        { key: 'creditAccount', header: 'Credit account' },
                        { key: 'amount', header: 'Amount' },
                        { key: 'status', header: 'Status' },
                      ],
                    })
                  }
                />
              </ListActionsMenu>
              <Button
                text="Record transaction"
                icon={<i className="ri-add-line" />}
                theme="default"
                type="button"
                onClick={() => {
                  setSheetKey((k) => k + 1);
                  setCreating(true);
                }}
              />
            </>
          }
        >
          <DynamicFilter
            searchValue={search}
            onSearchChange={(e) => setSearch(e.target.value)}
            onSearchClear={() => setSearch('')}
            searchPlaceholder="Search by description or reference..."
            filters={[]}
            className="p-0"
          />
          <DateRangePicker
            className="w-auto min-w-[220px]"
            placeholder="Date: all"
            clearable
            value={range}
            onChange={setRange}
          />
          <LocationScopeSelect value={scope} onChange={setScope} />
        </ListToolbar>

        {list.error ? (
          <ErrorState error={list.error} onRetry={() => void list.refetch()} />
        ) : (
          <DataTable
            onTableChange={onTableChange}
            columns={columns}
            data={rows}
            isLoading={list.isLoading}
            onRowClick={(row) =>
              row.journalEntryId &&
              router.push(`/accounting/journals?id=${row.journalEntryId}`)
            }
            emptyMessage="No transactions yet. Record a debit and credit to start the register."
            storageKey="recorded-transactions-table"
            {...tableProps(list.data?.meta, rows.length)}
          />
        )}
      </PageContainer>
      <RecordTransactionSheet
        key={sheetKey}
        open={creating}
        onClose={() => setCreating(false)}
      />
    </RootLayout>
  );
}
