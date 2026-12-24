'use client';

import { useState } from 'react';
import type { ColumnDef } from '@tanstack/react-table';
import { ArrowRight, Check, Plus, X } from '@phosphor-icons/react';
import Button from '@potta/components/button';
import { DataTable } from '@potta/components/ui/data-table';
import { Can, useCan } from '@/components/auth/can';
import { RowActionMenu } from '@/components/row-action-menu';
import { useServerPagination } from '@/hooks/use-server-pagination';
import { formatMoney } from '@/lib/money';
import ConfirmModal from '../../../_shared/ConfirmModal';
import { formatDate } from '../../../_shared/format';
import { ErrorState, StatusBadge, Tabs } from '../../../_shared/states';
import { useCancelTransfer, useCashBalances, useCashTransfers } from '../hooks';
import type { CashTransfer, CashTransferStatus } from '../utils/types';
import { ReceiveSheet, TransferSheet } from './TransferSheets';

const STATUS: Record<CashTransferStatus, { label: string; tone: 'success' | 'warning' | 'neutral' }> = {
  SENT: { label: 'In transit', tone: 'warning' },
  RECEIVED: { label: 'Done', tone: 'success' },
  CANCELLED: { label: 'Cancelled', tone: 'neutral' },
};

/** Transfers between the company's own cash and bank accounts. */
export default function TransferList() {
  const { canAccess } = useCan();
  const [status, setStatus] = useState<CashTransferStatus | 'ALL'>('ALL');
  const { page, limit, tableProps } = useServerPagination({ pageSize: 20, resetOn: [status] });
  const { data, isLoading, error, refetch } = useCashTransfers({ page, limit, status: status === 'ALL' ? undefined : status });
  const { data: balances } = useCashBalances();
  const cancel = useCancelTransfer();
  const [adding, setAdding] = useState(false);
  const [toReceive, setToReceive] = useState<CashTransfer | null>(null);
  const [toCancel, setToCancel] = useState<CashTransfer | null>(null);
  const rows = data?.data ?? [];

  const columns: ColumnDef<CashTransfer>[] = [
    { accessorKey: 'transferDate', header: 'Date', cell: ({ row }) => formatDate(row.original.transferDate) },
    {
      id: 'accounts',
      header: 'From and to',
      cell: ({ row }) => (
        <span className="flex items-center gap-2">
          {row.original.fromAccount.name}
          <ArrowRight size={14} aria-label="to" className="shrink-0 text-muted-foreground" />
          {row.original.toAccount.name}
        </span>
      ),
    },
    { accessorKey: 'amount', header: 'Amount', cell: ({ row }) => <span className="tabular-nums">{formatMoney(row.original.amount)}</span> },
    {
      accessorKey: 'fee',
      header: 'Fee',
      cell: ({ row }) => (Number(row.original.fee) ? <span className="tabular-nums">{formatMoney(row.original.fee)}</span> : '—'),
    },
    {
      id: 'difference',
      header: 'Difference',
      cell: ({ row: { original: t } }) => {
        const difference = t.receivedAmount == null ? 0 : Number(t.receivedAmount) - Number(t.amount);
        if (!difference) return '—';
        return (
          <span className={difference < 0 ? 'text-destructive' : 'text-success'} title={t.differenceReason ?? undefined}>
            {difference < 0 ? '−' : '+'}
            {formatMoney(Math.abs(difference))}
          </span>
        );
      },
    },
    { accessorKey: 'reference', header: 'Reference', cell: ({ row }) => row.original.reference || '—' },
    {
      accessorKey: 'status',
      header: 'Status',
      cell: ({ row }) => <StatusBadge tone={STATUS[row.original.status].tone}>{STATUS[row.original.status].label}</StatusBadge>,
    },
    {
      id: 'actions',
      enableHiding: false,
      header: '',
      cell: ({ row: { original: t } }) => (
        <RowActionMenu
          label="Transfer actions"
          items={[
            ...(t.status === 'SENT' && canAccess('Cashbook', 'update')
              ? [{ label: 'Money received', icon: <Check className="mr-2 h-4 w-4" />, onSelect: () => setToReceive(t) }]
              : []),
            ...(t.status !== 'CANCELLED' && canAccess('Cashbook', 'remove')
              ? [{ label: 'Cancel transfer', icon: <X className="mr-2 h-4 w-4" />, destructive: true, onSelect: () => setToCancel(t) }]
              : []),
          ]}
        />
      ),
    },
  ];

  return (
    <>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Tabs<CashTransferStatus | 'ALL'>
          variant="pills"
          tabs={[{ id: 'ALL', label: 'All' }, ...(['SENT', 'RECEIVED', 'CANCELLED'] as const).map((id) => ({ id, label: STATUS[id].label }))]}
          value={status}
          onChange={setStatus}
        />
        <Can resource="Cashbook" action="create">
          <Button text="New transfer" type="button" icon={<Plus className="h-4 w-4" />} onClick={() => setAdding(true)} />
        </Can>
      </div>
      {balances?.inTransit ? (
        <p className="rounded-[2px] bg-amber-50 px-3 py-2 text-sm text-amber-900">
          {formatMoney(balances.inTransit)} is still on its way. Confirm each transfer when the money arrives.
        </p>
      ) : null}
      {error ? (
        <ErrorState error={error} onRetry={() => void refetch()} />
      ) : (
        <DataTable
          columns={columns}
          data={rows}
          isLoading={isLoading}
          emptyMessage="No transfers yet"
          pageSizeOptions={[20, 50, 100]}
          {...tableProps(data?.meta, rows.length)}
          storageKey="cash-transfers-table"
        />
      )}
      <TransferSheet open={adding} onClose={() => setAdding(false)} />
      <ReceiveSheet transfer={toReceive} onClose={() => setToReceive(null)} />
      <ConfirmModal
        open={!!toCancel}
        title="Cancel this transfer?"
        message="The money goes back to the first account in the books. The transfer stays in the list as cancelled."
        confirmText="Cancel transfer"
        danger
        isLoading={cancel.isPending}
        onClose={() => setToCancel(null)}
        onConfirm={() => toCancel && cancel.mutate(toCancel.uuid, { onSuccess: () => setToCancel(null) })}
      />
    </>
  );
}
