'use client';
import type { ReportScopeMode } from '@/lib/reports-catalog';
import React, { useEffect, useState } from 'react';
import { useSearchParams } from 'next/navigation';
import type { ColumnDef, Table } from '@tanstack/react-table';
import { RowActionMenu } from '@/components/row-action-menu';
import { DataTable } from '@potta/components/ui/data-table';
import { useCan } from '@/components/auth/can';
import { useServerPagination } from '@/hooks/use-server-pagination';
import { formatAmount, formatDate } from '../../../_shared/format';
import { ErrorState } from '../../../_shared/states';
import useGetJournalEntries from '../hooks/useGetJournalEntries';
import { Journal } from '../utils/types';
import DeleteModal from './deleteModal';
import JournalViewSlider from './journalViewSlider';

const sumLines = (journal: Journal, key: 'debit' | 'credit') =>
  (journal.lines ?? []).reduce((sum, line) => sum + Number(line[key] ?? 0), 0);

const useDebounced = <T,>(value: T, delay = 300) => {
  const [debounced, setDebounced] = useState(value);
  useEffect(() => {
    const id = setTimeout(() => setDebounced(value), delay);
    return () => clearTimeout(id);
  }, [value, delay]);
  return debounced;
};

const JournalEntriesTable = ({
  search = '',
  scope = 'branch',
  onRowsChange,
  onTableChange,
}: {
  search?: string;
  scope?: ReportScopeMode;
  onRowsChange?: (rows: Journal[]) => void;
  onTableChange?: (table: Table<Journal>) => void;
}) => {
  const term = useDebounced(search.trim());
  const { page, limit, tableProps } = useServerPagination({ pageSize: 20, resetOn: [term, scope] });
  const { data, isLoading, error, refetch } = useGetJournalEntries({ page, limit, search: term, scope });
  const { canAccess } = useCan();
  const searchParams = useSearchParams();
  const [viewId, setViewId] = useState<string | null>(searchParams.get('id'));
  const [deleteId, setDeleteId] = useState<string | null>(null);

  useEffect(() => {
    const id = searchParams.get('id');
    if (id) setViewId(id);
  }, [searchParams]);

  const rows = data?.data ?? [];

  useEffect(() => {
    onRowsChange?.(data?.data ?? []);
  }, [data?.data, onRowsChange]);

  const columns: ColumnDef<Journal>[] = [
    {
      accessorKey: 'number',
      header: 'Entry #',
      cell: ({ row }) => row.original.number || row.original.referenceNumber || '—',
    },
    {
      accessorKey: 'date',
      header: 'Date',
      cell: ({ row }) => formatDate(row.original.date),
    },
    { accessorKey: 'type', header: 'Type' },
    {
      accessorKey: 'description',
      header: 'Description',
      cell: ({ row }) => (
        <span className="line-clamp-1 max-w-[320px]">{row.original.description}</span>
      ),
    },
    {
      id: 'debit',
      header: 'Debit',
      cell: ({ row }) => formatAmount(sumLines(row.original, 'debit')),
    },
    {
      id: 'credit',
      header: 'Credit',
      cell: ({ row }) => formatAmount(sumLines(row.original, 'credit')),
    },
    {
      id: 'source',
      header: 'Source',
      cell: ({ row }) => row.original.sourceDocumentType || 'Manual',
    },
    {
      id: 'actions',
      enableHiding: false,
      header: '',
      cell: ({ row }) => (
        <RowActionMenu
          label="Journal actions"
          items={[
            {
              label: 'View',
              icon: <i className="ri-eye-line mr-2" />,
              onSelect: () => setViewId(row.original.uuid),
            },
            ...(canAccess('JournalEntries', 'delete')
              ? [{
                  label: 'Delete',
                  icon: <i className="ri-delete-bin-line mr-2" />,
                  destructive: true,
                  onSelect: () => setDeleteId(row.original.uuid),
                }]
              : []),
          ]}
        />
      ),
    },
  ];

  if (error) return <ErrorState error={error} onRetry={() => refetch()} />;
  return (
    <>
      <DataTable
        columns={columns}
        data={rows}
        isLoading={isLoading}
        emptyMessage={term ? 'No matching entries' : 'No journal entries'}
        onTableChange={onTableChange}
        onRowClick={(row) => setViewId(row.uuid)}
        storageKey="journals-table"
        {...tableProps(data?.meta, rows.length)}
      />
      <JournalViewSlider
        journalId={viewId ?? undefined}
        open={!!viewId}
        setOpen={(open) => !open && setViewId(null)}
      />
      <DeleteModal
        journalID={deleteId ?? ''}
        open={!!deleteId}
        setOpen={(open) => !open && setDeleteId(null)}
      />
    </>
  );
};

export default JournalEntriesTable;
