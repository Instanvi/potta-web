'use client';
import { useEffect, useMemo, useState } from 'react';
import { useSearchParams } from 'next/navigation';
import { ColumnDef, PaginationState } from '@tanstack/react-table';
import { DataTable, useDataTableHandle } from '@potta/components/ui/data-table';
import { ListActionsMenu } from '@/components/list-actions-menu';
import Search from '@potta/components/search';
import Select from '@potta/components/select';
import { DateRangePicker, DateRangeValue } from '@potta/components/ui/date-picker';
import { BooksBalanceBar } from '../../../_shared/BooksBalanceBar';
import { formatAmount, formatDate, startOfMonth, today } from '../../../_shared/format';
import { ErrorState, ListToolbar } from '../../../_shared/states';
import { ExportButton } from '@/components/export-button';
import { useGeneralLedger } from '../hooks';
import { GeneralLedgerEntry } from '../utils/types';
import axios from 'config/axios.config';
import { InlineValueSkeleton } from '@/components/skeletons/blocks';

const GeneralLedgerTab = () => {
  const searchParams = useSearchParams();
  const [startDate, setStartDate] = useState(startOfMonth());
  const [endDate, setEndDate] = useState(today());
  const [search, setSearch] = useState('');
  const [sourceFilter, setSourceFilter] = useState('all');
  const [pagination, setPagination] = useState<PaginationState>({
    pageIndex: 0,
    pageSize: 20,
  });

  useEffect(() => {
    const accountId = searchParams.get('accountId');
    if (!accountId) return;
    void axios.get(`/accounting/accounts/${accountId}`).then((res) => {
      const code = res.data?.code ?? res.data?.data?.code;
      if (code) setSearch(String(code));
    }).catch(() => undefined);
  }, [searchParams]);

  const { data, isLoading, isFetching, error, refetch } = useGeneralLedger({
    page: pagination.pageIndex + 1,
    limit: pagination.pageSize,
    startDate: startDate || undefined,
    endDate: endDate ? `${endDate}T23:59:59.999Z` : undefined,
  });

  // TODO: search/source filters are client-only on the current page. Backend searchableColumns for
  // /ledgers/general is only accountNumber + accountName (no journal #, description or source), so
  // pass `search` to the API once those columns are added (parallel backend task).
  const rows = useMemo(() => {
    const q = search.trim().toLowerCase();
    return (data?.data ?? []).filter((row) => {
      if (sourceFilter !== 'all' && (row.sourceModule || '') !== sourceFilter) return false;
      if (!q) return true;
      return [
        row.journalEntryNumber,
        row.accountNumber,
        row.accountName,
        row.description,
        row.sourceModule,
      ]
        .filter(Boolean)
        .some((v) => String(v).toLowerCase().includes(q));
    });
  }, [data?.data, search, sourceFilter]);

  const sources = useMemo(() => {
    const set = new Set<string>();
    (data?.data ?? []).forEach((r) => {
      if (r.sourceModule) set.add(r.sourceModule);
    });
    return Array.from(set).sort();
  }, [data?.data]);
  const pageTotals = useMemo(
    () =>
      rows.reduce(
        (acc, r) => ({
          debit: acc.debit + Number(r.debitAmount ?? 0),
          credit: acc.credit + Number(r.creditAmount ?? 0),
        }),
        { debit: 0, credit: 0 }
      ),
    [rows]
  );

  const { table, onTableChange } = useDataTableHandle<GeneralLedgerEntry>();
  const columns: ColumnDef<GeneralLedgerEntry>[] = [
    {
      accessorKey: 'transactionDate',
      header: 'Date',
      cell: ({ row }) => formatDate(row.original.transactionDate),
    },
    { accessorKey: 'journalEntryNumber', header: 'Journal #' },
    { accessorKey: 'accountNumber', header: 'Account' },
    { accessorKey: 'accountName', header: 'Account name' },
    {
      accessorKey: 'description',
      header: 'Description',
      cell: ({ row }) => (
        <span className="line-clamp-1 max-w-[280px]">{row.original.description}</span>
      ),
    },
    {
      accessorKey: 'debitAmount',
      header: 'Debit',
      cell: ({ row }) =>
        Number(row.original.debitAmount) ? formatAmount(row.original.debitAmount) : '',
    },
    {
      accessorKey: 'creditAmount',
      header: 'Credit',
      cell: ({ row }) =>
        Number(row.original.creditAmount) ? formatAmount(row.original.creditAmount) : '',
    },
    { accessorKey: 'sourceModule', header: 'Source' },
  ];

  const changeRange = ({ from, to }: DateRangeValue) => {
    setStartDate(from ?? '');
    setEndDate(to ?? '');
    setPagination((p) => ({ ...p, pageIndex: 0 }));
  };

  return (
    <div className="flex flex-col gap-4">
      <ListToolbar
        actions={
          <ListActionsMenu table={table}>
            <ExportButton
              asItem
              filename="general-ledger"
              rows={rows}
              columns={[
                {
                  key: 'transactionDate',
                  header: 'Date',
                  value: (row) => formatDate(row.transactionDate),
                },
                { key: 'journalEntryNumber', header: 'Journal #' },
                { key: 'accountNumber', header: 'Account' },
                { key: 'accountName', header: 'Account name' },
                { key: 'description', header: 'Description' },
                {
                  key: 'debitAmount',
                  header: 'Debit',
                  value: (row) =>
                    Number(row.debitAmount) ? formatAmount(row.debitAmount) : '',
                },
                {
                  key: 'creditAmount',
                  header: 'Credit',
                  value: (row) =>
                    Number(row.creditAmount) ? formatAmount(row.creditAmount) : '',
                },
                { key: 'sourceModule', header: 'Source' },
              ]}
            />
          </ListActionsMenu>
        }
      >
        <DateRangePicker
          id="ledgerPeriod"
          className="w-72"
          clearable
          value={{ from: startDate, to: endDate }}
          onChange={changeRange}
        />
        <Search
          placeholder="Search journal, account, description…"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          onClear={() => setSearch('')}
          className="w-full max-w-sm"
        />
        <Select
          name="Filter by source"
          SelectClass="w-44 shrink-0"
          selectedValue={sourceFilter}
          onChange={setSourceFilter}
          options={[
            { value: 'all', label: 'All sources' },
            ...sources.map((s) => ({ value: s, label: s })),
          ]}
        />
        {isFetching && !isLoading && (
          <span className="pb-2.5 text-sm text-muted-foreground">Refreshing…</span>
        )}
      </ListToolbar>

      {error ? (
        <ErrorState error={error} onRetry={() => refetch()} />
      ) : (
        <>
          <BooksBalanceBar
            items={[
              {
                label: 'Debit (this page)',
                value: isLoading ? <InlineValueSkeleton /> : formatAmount(pageTotals.debit),
              },
              {
                label: 'Credit (this page)',
                value: isLoading ? <InlineValueSkeleton /> : formatAmount(pageTotals.credit),
              },
            ]}
            total={{
              label: 'Entries in period',
              value: isLoading ? <InlineValueSkeleton className="h-5 w-12" /> : (data?.meta?.totalItems ?? rows.length),
            }}
          />
          <DataTable
            onTableChange={onTableChange}
            columns={columns}
            data={rows}
            isLoading={isLoading}
            emptyMessage="No ledger entries in this period"
            manualPagination={!search && sourceFilter === 'all'}
            pageCount={
              search || sourceFilter !== 'all' ? undefined : (data?.meta?.totalPages ?? 1)
            }
            totalRows={
              search || sourceFilter !== 'all' ? rows.length : (data?.meta?.totalItems ?? 0)
            }
            pagination={pagination}
            onPaginationChange={setPagination}
            pageSize={pagination.pageSize}
            pageSizeOptions={[20, 50, 100]}
            storageKey="general-ledger-table"
          />
        </>
      )}
    </div>
  );
};

export default GeneralLedgerTab;
