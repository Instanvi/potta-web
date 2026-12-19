'use client';
import { Check } from '@phosphor-icons/react';
import React, { useState } from 'react';
import { toast } from 'sonner';
import { useGetAllSalesReceipts } from '../hooks/useGetAllReceipts';
import { Filters, SalesReceipt } from '../utils/types';
import DynamicFilter from '@potta/components/dynamic-filter';
import ViewReceiptSlider from './viewSlider';
import DeleteModal from './deleteModal';
import Button from '@potta/components/button';
import {
  DropdownMenu,
  DropdownMenuTrigger,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
} from '@potta/components/shadcn/dropdown';
import { ColumnDef } from '@tanstack/react-table';
import Link from 'next/link';
import { DataTable, useDataTableHandle } from '@potta/components/ui/data-table';
import { ListActionsMenu, ListActionItem } from '@/components/list-actions-menu';
import { useServerPagination } from '@/hooks/use-server-pagination';
import { useDebouncedValue } from '@/hooks/use-debounced-value';
import { ErrorState, ListToolbar, StatusBadge } from '../../../_shared/states';
import {
  EntityOverview,
  formatXaf,
  useOverviewPeriod,
} from '../../../_shared/EntityOverview';
import { useEntitySummary } from '../../../_shared/useEntitySummary';
import ConfirmModal from '../../../_shared/ConfirmModal';
import { exportRows } from '@/lib/export-file';
import { sendPartyDocument } from '@/lib/document-send';
import type { DocumentChannel } from '@/components/document-channel-menu';
import { usePaymentMethods } from '@potta/app/(routes)/accounting/payment-methods/hooks';
import { paymentMethodDisplayLabel } from '@/lib/payment-method-labels';


/** saleDate range for a date preset, as a nestjs-paginate $btw filter (local days). */
const saleDateFilter = (range: string): string | undefined => {
  if (range === 'all') return undefined;
  const now = new Date();
  const day = (offset: number) => new Date(now.getFullYear(), now.getMonth(), now.getDate() + offset);
  const endOf = (d: Date) => new Date(d.getFullYear(), d.getMonth(), d.getDate(), 23, 59, 59, 999);
  const bounds: Record<string, [Date, Date]> = {
    today: [day(0), endOf(day(0))],
    yesterday: [day(-1), endOf(day(-1))],
    this_week: [day(-now.getDay()), endOf(day(0))],
    this_month: [new Date(now.getFullYear(), now.getMonth(), 1), endOf(day(0))],
  };
  const b = bounds[range];
  return b ? `$btw:${b[0].toISOString()},${b[1].toISOString()}` : undefined;
};

// Updated type to match the actual response structure
type ResponseSalesReceipt = {
  uuid: string;
  branchId: string;
  createdAt: string;
  createdBy: string;
  openedBy?: string | null;
  openedAt?: string | null;
  updatedBy: string | null;
  deletedAt: string | null;
  updatedAt: string;
  saleReceiptId: string;
  saleDate: string;
  totalAmount: number;
  taxAmount: number;
  receiptNumber: string;
  notes: string;
  paymentReference: string;
  discountAmount: number;
  paymentMethod: string;
  salePerson: {
    uuid: string;
    name: string;
    email?: string;
    phone?: string;
    [key: string]: any;
  };
  customer: {
    uuid: string;
    firstName: string;
    lastName: string;
    email: string;
    phone: string;
    customerId: string;
    [key: string]: any;
  };
  lineItems: Array<{
    uuid: string;
    description: string;
    quantity: number;
    discountType: string;
    unitPrice: number;
    discountCap: number;
    totalAmount: number;
    taxRate: number;
    taxAmount: number;
    discountRate: number;
    discountAmount: number | null;
    [key: string]: any;
  }>;
};

const SaleTable = () => {
  const [openViewModal, setOpenViewModal] = useState<string | null>(null);
  const [openDeleteModal, setOpenDeleteModal] = useState<string | null>(null);
  const [openUpdateModal, setOpenUpdateModal] = useState<string | null>(null);
  const [isViewOpen, setIsViewOpen] = useState(false);
  const [isEditOpen, setIsEditOpen] = useState(false);
  const [isDeleteOpen, setIsDeleteOpen] = useState(false);
  const [receiptDetails, setReceiptDetails] =
    useState<ResponseSalesReceipt | null>(null);
  const [sendTarget, setSendTarget] = useState<{
    receipt: ResponseSalesReceipt;
    channel: DocumentChannel;
  } | null>(null);
  const [sending, setSending] = useState(false);

  // Filter state
  const [searchValue, setSearchValue] = useState('');
  const [methodFilter, setMethodFilter] = useState('all');
  const [userFilter, setUserFilter] = useState('all');
  const [dateFilter, setDateFilter] = useState('all');
  const [sortBy, setSortBy] = useState('createdAt:DESC');
  const period = useOverviewPeriod('all');
  const summarySaleDateBtw =
    period.range.from && period.range.to
      ? `$btw:${new Date(`${period.range.from}T00:00:00`).toISOString()},${new Date(`${period.range.to}T23:59:59.999`).toISOString()}`
      : undefined;
  const { data: summary, isLoading: summaryLoading } = useEntitySummary<{
    salesCount: number;
    totalAmount: number;
    taxAmount: number;
    discountAmount: number;
    averageAmount: number;
    byPaymentMethod: Array<{ paymentMethod: string; count: number; totalAmount: number }>;
  }>('/sales-receipt/summary', undefined, { 'filter.saleDate': summarySaleDateBtw });
  const cashTotal =
    summary?.byPaymentMethod?.find((m) => m.paymentMethod?.toUpperCase() === 'CASH')
      ?.totalAmount ?? 0;
  const search = useDebouncedValue(searchValue.trim(), 300);

  const { page, limit, tableProps } = useServerPagination({
    pageSize: 20,
    resetOn: [sortBy, search, dateFilter, methodFilter, userFilter],
  });
  const [sortColumn, sortOrder] = sortBy.split(':') as [Filters['sortBy'], Filters['sortOrder']];

  const saleDate = saleDateFilter(dateFilter);
  const filter: Filters = {
    limit,
    page,
    sortBy: sortColumn,
    sortOrder,
    ...(search ? { search } : {}),
    ...(saleDate ? { 'filter.saleDate': saleDate } : {}),
    ...(methodFilter !== 'all' ? { paymentMethod: methodFilter } : {}),
    ...(userFilter !== 'all' ? { userId: userFilter } : {}),
  };

  const { data, isLoading, error, refetch } = useGetAllSalesReceipts(filter);
  const { data: paymentMethodsData } = usePaymentMethods({ page: 1, limit: 100 });
  const orgPaymentMethods = (paymentMethodsData?.data ?? []).map((m) => ({
    code: m.code,
    name: m.name,
  }));
  const methodLabel = (code?: string | null) =>
    paymentMethodDisplayLabel(code, orgPaymentMethods);

  const methodOptions = [
    { label: 'All Methods', value: 'all' },
    ...(orgPaymentMethods.length > 0
      ? orgPaymentMethods.map((m) => ({ label: m.name, value: m.code }))
      : [
          { label: 'Cash', value: 'CASH' },
          { label: 'Mobile Money', value: 'MOBILE_MONEY' },
          { label: 'Bank Transfer', value: 'BANK_TRANSFER' },
          { label: 'Credit Card', value: 'CREDIT_CARD' },
          { label: 'Digital Wallet', value: 'DIGITAL_WALLET' },
          { label: 'Credit', value: 'CREDIT' },
          { label: 'Other', value: 'OTHER' },
        ]),
  ];

  const userIds: string[] = Array.from(
    new Set<string>(
      ((data?.data ?? []) as ResponseSalesReceipt[])
        .flatMap((r) => [r.createdBy, r.openedBy])
        .filter((id): id is string => typeof id === 'string' && id.length > 0),
    ),
  );
  if (userFilter !== 'all' && !userIds.includes(userFilter)) {
    userIds.unshift(userFilter);
  }
  const userOptions = [
    { label: 'All Users', value: 'all' },
    ...userIds.map((id) => ({
      label: id.length > 12 ? `${id.slice(0, 8)}…` : id,
      value: id,
    })),
  ];

  const handleRowClick = (row: ResponseSalesReceipt) => {
    setOpenViewModal(row.uuid);
    setIsViewOpen(true);
  };

  const handleSearchChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setSearchValue(e.target.value);
  };

  const handleSearchClear = () => {
    setSearchValue('');
  };

  const filterConfig = [
    {
      key: 'method',
      label: 'Method',
      options: methodOptions,
      value: methodFilter,
      onChange: setMethodFilter,
      selectClassName: 'min-w-[140px]',
    },
    {
      key: 'user',
      label: 'User',
      options: userOptions,
      value: userFilter,
      onChange: setUserFilter,
      selectClassName: 'min-w-[140px]',
    },
    {
      key: 'date',
      label: 'Date',
      options: [
        { label: 'All Time', value: 'all' },
        { label: 'Today', value: 'today' },
        { label: 'Yesterday', value: 'yesterday' },
        { label: 'This Week', value: 'this_week' },
        { label: 'This Month', value: 'this_month' },
      ],
      value: dateFilter,
      onChange: setDateFilter,
      selectClassName: 'min-w-[140px]',
    },
    {
      key: 'sort',
      label: 'Sort by',
      options: [
        { label: 'Newest First', value: 'createdAt:DESC' },
        { label: 'Oldest First', value: 'createdAt:ASC' },
        { label: 'Recently Updated', value: 'updatedAt:DESC' },
        { label: 'Sale date (newest)', value: 'saleDate:DESC' },
        { label: 'Amount (highest)', value: 'totalAmount:DESC' },
      ],
      value: sortBy,
      onChange: setSortBy,
      selectClassName: 'min-w-[140px]',
    },
  ];

  const { table, onTableChange } = useDataTableHandle<ResponseSalesReceipt>();
  const columns: ColumnDef<ResponseSalesReceipt>[] = [
    {
      accessorKey: 'saleDate',
      header: 'Date',
      cell: ({ row: { original } }) => (
        <div className="">
          {new Date(original.saleDate).toLocaleDateString()}
        </div>
      ),
    },
    {
      accessorKey: 'type',
      header: 'Type',
      cell: () => <div className="">Sale</div>,
    },
    {
      accessorKey: 'customer',
      header: 'Customer',
      cell: ({ row: { original } }) => (
        <div className="truncate">
          {original.customer
            ? `${original.customer.firstName} ${original.customer.lastName}`.trim()
            : 'Walk-in'}
        </div>
      ),
    },
    {
      accessorKey: 'paymentMethod',
      header: 'Method',
      cell: ({ row: { original } }) => (
        <div className="">{methodLabel(original.paymentMethod)}</div>
      ),
    },
    {
      accessorKey: 'createdBy',
      header: 'Cashier',
      cell: ({ row: { original } }) => {
        const id = original.createdBy || '';
        const short = id.length > 12 ? `${id.slice(0, 8)}…` : id || '—';
        return (
          <div className="max-w-[8rem] truncate font-mono text-xs" title={id || undefined}>
            {short}
          </div>
        );
      },
    },
    {
      accessorKey: 'openedBy',
      header: 'Opened by',
      cell: ({ row: { original } }) => {
        const cashier = original.createdBy || '';
        const opener = original.openedBy || '';
        if (!opener || opener === cashier) {
          return <div className="text-muted-foreground">—</div>;
        }
        const short = opener.length > 12 ? `${opener.slice(0, 8)}…` : opener;
        return (
          <div className="max-w-[8rem] truncate font-mono text-xs" title={opener}>
            {short}
          </div>
        );
      },
    },
    {
      accessorKey: 'notes',
      header: 'Memo',
      cell: ({ row: { original } }) => (
        <div className="max-w-[14rem] truncate">{original.notes || '—'}</div>
      ),
    },
    {
      accessorKey: 'totalAmount',
      header: 'Total',
      cell: ({ row: { original } }) => (
        <div className="tabular-nums">
          XAF {Number(original.totalAmount || 0).toLocaleString()}
        </div>
      ),
    },
    {
      id: 'resolution',
      header: 'Resolution',
      cell: () => (
        <StatusBadge tone="success">
          <Check size={14} weight="bold" />
          Closed
        </StatusBadge>
      ),
    },
    {
      id: 'actions',
      enableHiding: false,
      header: '',
      cell: ({ row: { original } }) => {
        const customerEmail = (original.customer?.email || '').trim();
        const customerPhone = (original.customer?.phone || '').trim();
        const hasCustomer = Boolean(original.customer);

        return (
          <div className="flex justify-center">
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <button
                  type="button"
                  className="rounded-full p-2 hover:bg-black/[0.04]"
                  onClick={(e) => e.stopPropagation()}
                >
                  <i className="ri-more-2-fill text-muted-foreground" />
                </button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" className="w-56">
                <DropdownMenuItem
                  onClick={(e) => {
                    e.stopPropagation();
                    setOpenViewModal(original.uuid);
                    setReceiptDetails(original);
                    setIsViewOpen(true);
                  }}
                  className="cursor-pointer"
                >
                  <i className="ri-eye-line mr-2" />
                  View
                </DropdownMenuItem>
                {hasCustomer ? (
                  <>
                    <DropdownMenuSeparator />
                    <DropdownMenuItem
                      disabled={!customerEmail || sending}
                      title={
                        customerEmail
                          ? `Email download link to ${customerEmail}`
                          : 'Add a customer email first'
                      }
                      onClick={(e) => {
                        e.stopPropagation();
                        if (!customerEmail) return;
                        setSendTarget({ receipt: original, channel: 'email' });
                      }}
                      className="cursor-pointer"
                    >
                      <i className="ri-mail-line mr-2" />
                      <span className="flex min-w-0 flex-col">
                        <span>Send by email</span>
                        <span className="truncate text-xs text-muted-foreground">
                          {customerEmail || 'No email on file'}
                        </span>
                      </span>
                    </DropdownMenuItem>
                    <DropdownMenuItem
                      disabled={!customerPhone || sending}
                      title={
                        customerPhone
                          ? `Text download link to ${customerPhone}`
                          : 'Add a customer phone first'
                      }
                      onClick={(e) => {
                        e.stopPropagation();
                        if (!customerPhone) return;
                        setSendTarget({ receipt: original, channel: 'sms' });
                      }}
                      className="cursor-pointer"
                    >
                      <i className="ri-message-2-line mr-2" />
                      <span className="flex min-w-0 flex-col">
                        <span>Send by SMS</span>
                        <span className="truncate text-xs text-muted-foreground">
                          {customerPhone || 'No phone on file'}
                        </span>
                      </span>
                    </DropdownMenuItem>
                    <DropdownMenuSeparator />
                  </>
                ) : null}
                <DropdownMenuItem
                  onClick={(e) => {
                    e.stopPropagation();
                    setOpenDeleteModal(original.uuid);
                    setReceiptDetails(original);
                    setIsDeleteOpen(true);
                  }}
                  className="cursor-pointer text-destructive"
                >
                  <i className="ri-delete-bin-line mr-2" />
                  Delete
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          </div>
        );
      },
    },
  ];

  const receiptsData: ResponseSalesReceipt[] = data?.data || [];

  return (
    <div className="flex flex-col gap-4">
      <EntityOverview
        title="Sales overview"
        variant="banner"
        period={period}
        isLoading={summaryLoading}
        stats={[
          {
            label: 'Gross sales',
            value: formatXaf(summary?.totalAmount),
            hint: `${summary?.salesCount ?? 0} receipts`,
            tone: 'success',
          },
          {
            label: 'Cash',
            value: formatXaf(cashTotal),
            hint: 'Cash receipts',
          },
          {
            label: 'Average sale',
            value: formatXaf(summary?.averageAmount),
            hint: 'Per receipt',
          },
          {
            label: 'Tax collected',
            value: formatXaf(summary?.taxAmount),
            hint: `Discount ${formatXaf(summary?.discountAmount)}`,
          },
        ]}
      />
      <ListToolbar
        className="items-center"
        actions={
          <>
            <ListActionsMenu table={table}>
            <ListActionItem
              label="Export"
              icon={<i className="ri-upload-2-line mr-2" />}
              disabled={receiptsData.length === 0}
              onSelect={() =>
                void exportRows({
                  filename: 'sales',
                  rows: receiptsData,
                  columns: [
                    { key: 'receiptNumber', header: 'Receipt' },
                    {
                      key: 'saleDate',
                      header: 'Date',
                      value: (row) =>
                        row.saleDate ? new Date(row.saleDate).toLocaleDateString() : '',
                    },
                    {
                      key: 'customer',
                      header: 'Customer',
                      value: (row) =>
                        row.customer
                          ? `${row.customer.firstName} ${row.customer.lastName}`.trim()
                          : '',
                    },
                    { key: 'paymentMethod', header: 'Method' },
                    { key: 'notes', header: 'Memo' },
                    { key: 'totalAmount', header: 'Total' },
                    { key: 'paymentReference', header: 'Reference' },
                  ],
                })
              }
            />
            </ListActionsMenu>
            <Link href={'/pos/sales/new'}>
              <Button
                text={'Create Sale'}
                icon={<i className="ri-file-add-line"></i>}
                theme="default"
                type={'button'}
              />
            </Link>
          </>
        }
      >
        <DynamicFilter
          searchValue={searchValue}
          onSearchChange={handleSearchChange}
          onSearchClear={handleSearchClear}
          searchPlaceholder="Search receipts by customer, ID, or memo..."
          filters={filterConfig}
          className="w-full p-0"
        />
      </ListToolbar>

      {error ? (
        <ErrorState error={error} onRetry={() => refetch()} />
      ) : (
        <DataTable
          onTableChange={onTableChange}
          columns={columns}
          data={receiptsData}
          onRowClick={handleRowClick}
          isLoading={isLoading}
          {...tableProps(data?.meta, receiptsData.length)}
        
          storageKey="pos-sales-table"
        />
      )}

      {/* Add your modal components here when implemented */}

      {openDeleteModal && (
        <DeleteModal
          recieptID={openDeleteModal}
          open={isDeleteOpen}
          setOpen={setIsDeleteOpen}
        />
      )}
      {openViewModal && (
        <ViewReceiptSlider
          receiptId={openViewModal}
          open={isViewOpen}
          setOpen={setIsViewOpen}
        />
      )}
      <ConfirmModal
        open={Boolean(sendTarget)}
        title={
          sendTarget?.channel === 'sms'
            ? 'Send receipt by SMS?'
            : 'Send receipt by email?'
        }
        message={
          sendTarget?.channel === 'sms'
            ? `Text a download link for receipt ${
                sendTarget.receipt.receiptNumber ||
                sendTarget.receipt.saleReceiptId
              } to ${sendTarget.receipt.customer?.phone?.trim() || 'the customer'}?`
            : `Email a download link for receipt ${
                sendTarget?.receipt.receiptNumber ||
                sendTarget?.receipt.saleReceiptId ||
                ''
              } to ${sendTarget?.receipt.customer?.email?.trim() || 'the customer'}?`
        }
        confirmText="Send"
        isLoading={sending}
        onClose={() => {
          if (!sending) setSendTarget(null);
        }}
        onConfirm={() => {
          if (!sendTarget) return;
          const { receipt, channel } = sendTarget;
          const email = (receipt.customer?.email || '').trim();
          const phone = (receipt.customer?.phone || '').trim();
          setSending(true);
          void sendPartyDocument('sales_receipt', receipt.uuid, {
            channel,
            to: channel === 'email' ? email : undefined,
            phone: channel === 'sms' ? phone : undefined,
          })
            .then((res) => {
              toast.success(
                res.channel === 'sms'
                  ? `Receipt texted to ${res.to}`
                  : `Receipt emailed to ${res.to}`,
              );
              setSendTarget(null);
            })
            .catch((err: unknown) => {
              const message =
                err && typeof err === 'object' && 'response' in err
                  ? String(
                      (
                        err as {
                          response?: { data?: { message?: string } };
                        }
                      ).response?.data?.message || '',
                    )
                  : '';
              toast.error(message || 'Failed to send receipt download link');
            })
            .finally(() => setSending(false));
        }}
      />
    </div>
  );
};

export default SaleTable;
