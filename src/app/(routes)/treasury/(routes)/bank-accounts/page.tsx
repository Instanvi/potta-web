'use client';
import React, { useEffect, useState } from 'react';
import { getCoreRowModel, useReactTable } from '@tanstack/react-table';
import BankAccountCard from './components/BankAccountCard';
import BankAccountCardSkeleton from './components/BankAccountCardSkeleton';
import BankAccountsFilter from './components/filters';
import CustomDeleteModal from './components/DeleteModal';
import { useGetBankAccounts } from './hooks/useGetBankAccounts';
import { useDeleteBankAccount } from './hooks/useDeleteBankAccount';
import { toast } from 'sonner';
import { useRouter } from 'next/navigation';
import RootLayout from '@potta/app/(routes)/layout';
import { DataTablePagination } from '@potta/components/ui/data-table-pagination';
import { useServerPagination } from '@/hooks/use-server-pagination';
import {
  EmptyState,
  ErrorState,
  PageContainer,
} from '../../../_shared/states';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@potta/components/shadcn/select';

/** "all" lists every account; the backend defaults to active when nothing is sent. */
const STATUS_OPTIONS = [
  { id: 'true', label: 'Active accounts' },
  { id: 'false', label: 'Inactive accounts' },
  { id: 'all', label: 'All accounts' },
] as const;

const BankAccountsPage = () => {
  const [search, setSearch] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');
  const [status, setStatus] = useState<(typeof STATUS_OPTIONS)[number]['id']>('true');
  const [deleteOpen, setDeleteOpen] = useState(false);
  const [deleteId, setDeleteId] = useState<string | null>(null);
  const deleteAccount = useDeleteBankAccount();
  const router = useRouter();

  useEffect(() => {
    const t = setTimeout(() => setDebouncedSearch(search.trim()), 300);
    return () => clearTimeout(t);
  }, [search]);

  const { page, limit, tableProps } = useServerPagination({
    pageSize: 8,
    resetOn: [debouncedSearch, status],
  });

  const { data, isLoading, isError, error, refetch } = useGetBankAccounts({
    page,
    limit,
    sortBy: 'createdAt:DESC',
    is_active: status,
    ...(debouncedSearch ? { search: debouncedSearch } : {}),
  });
  const accounts: any[] = Array.isArray(data?.data) ? data.data : [];

  // Headless table so the card grid gets the standard DataTable pager.
  const pageProps = tableProps(data?.meta, accounts.length);
  const pager = useReactTable({
    data: accounts,
    columns: [],
    getCoreRowModel: getCoreRowModel(),
    manualPagination: true,
    pageCount: pageProps.pageCount,
    onPaginationChange: pageProps.onPaginationChange,
    state: { pagination: pageProps.pagination },
  });

  // Handler to open delete modal from card
  const handleOpenDelete = (id: string) => {
    setDeleteId(id);
    setDeleteOpen(true);
  };

  // Handler to actually delete
  const handleDelete = () => {
    if (!deleteId) return;
    deleteAccount.mutate(deleteId, {
      onSuccess: () => {
        toast.success('Bank account deleted successfully!');
        setDeleteOpen(false);
        setDeleteId(null);
        router.push('/treasury/bank-accounts');
      },
      onError: () => {
        toast.error('Failed to delete bank account, please try again later.');
      },
    });
  };

  return (
    <RootLayout>
      <PageContainer>
        
        <BankAccountsFilter
          search={search}
          onSearchChange={setSearch}
          rows={accounts}
        />

        <Select value={status} onValueChange={(value) => setStatus(value as typeof status)}>
          <SelectTrigger className="mb-5 h-10 w-fit min-w-44 py-2">
            <SelectValue />
          </SelectTrigger>
          <SelectContent className="bg-white">
            {STATUS_OPTIONS.map((option) => (
              <SelectItem key={option.id} value={option.id}>
                {option.label}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>

        {isError ? (
          <ErrorState error={error} onRetry={() => refetch()} />
        ) : !isLoading && accounts.length === 0 ? (
          <EmptyState
            title={
              debouncedSearch
                ? 'No accounts match this search'
                : status === 'false'
                  ? 'No inactive accounts'
                  : 'No bank accounts yet'
            }
            description={
              debouncedSearch
                ? 'Clear the search to see all accounts.'
                : status === 'false'
                  ? 'Deactivated accounts show up here.'
                  : 'Add a bank account or card to track its balance and transactions.'
            }
          />
        ) : (
          <>
            <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4">
              {isLoading
                ? Array.from({ length: limit }).map((_, index) => (
                    <BankAccountCardSkeleton key={index} />
                  ))
                : accounts.map((account: any) => (
                    <BankAccountCard
                      key={account.uuid || account.account_number}
                      bankName={account.bank_name}
                      last4={
                        account.account_type === 'Bank_Account' &&
                        account.account_number
                          ? account.account_number.slice(-4)
                          : (account.account_type === 'Debit_Card' ||
                              account.account_type === 'Credit_Card') &&
                            account.card_number
                          ? account.card_number.slice(-4)
                          : undefined
                      }
                      balance={account.current_balance}
                      currency={account.currency}
                      id={account.uuid}
                      accountType={account.account_type}
                      cardType={account.card_type}
                      accountName={account.account_name}
                      onDelete={handleOpenDelete}
                    />
                  ))}
            </div>
            {!isLoading && (
              <div className="mt-6 dashboard-panel overflow-hidden">
                <DataTablePagination
                  table={pager}
                  pageSizeOptions={[8, 12, 24, 48]}
                  totalRowsOverride={pageProps.totalRows}
                />
              </div>
            )}
          </>
        )}

        {/* Custom Delete Modal rendered once at the root */}
        {deleteId && (
          <CustomDeleteModal
            accountId={deleteId}
            open={deleteOpen}
            setOpen={setDeleteOpen}
            onDelete={handleDelete}
          />
        )}
      </PageContainer>
    </RootLayout>
  );
};
export default BankAccountsPage;
