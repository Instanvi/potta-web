import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { cashAccounts, useChartAccounts } from '@/lib/chart-accounts';
import { apiErrorMessage } from '../../../_shared/format';
import { cashbookApi, cashbookKeys, cashTransferApi } from '../utils/api';
import { CashbookEntryPayload, CashbookFilter, CashTransferPayload, CashTransferStatus, ReceiveTransferPayload } from '../utils/types';

export const useCashbookEntries = (filter: CashbookFilter) =>
  useQuery({
    queryKey: cashbookKeys.list(filter),
    queryFn: () => cashbookApi.list(filter),
  });

export const useCashbookDays = (filter: CashbookFilter, enabled = true) =>
  useQuery({
    queryKey: cashbookKeys.days(filter),
    queryFn: () => cashbookApi.dailyTotals(filter),
    enabled,
  });

/** The cash and bank accounts an entry can use, without the group accounts above them (52, 57). */
export const useCashAccounts = () => {
  const { data = [], isLoading } = useChartAccounts();
  return { data: cashAccounts(data).filter((a) => a.code.length >= 3), isLoading };
};

const useInvalidateCashbook = () => {
  const queryClient = useQueryClient();
  return () => {
    queryClient.invalidateQueries({ queryKey: cashbookKeys.all });
    queryClient.invalidateQueries({ queryKey: ['ledgers'] });
  };
};

export const useCreateCashbookEntry = () => {
  const invalidate = useInvalidateCashbook();
  return useMutation({
    mutationFn: (data: CashbookEntryPayload) => cashbookApi.create(data),
    onSuccess: () => {
      invalidate();
      toast.success('Cashbook entry recorded');
    },
    onError: (error) => toast.error(apiErrorMessage(error, 'Failed to record entry')),
  });
};

export const useUpdateCashbookEntry = () => {
  const invalidate = useInvalidateCashbook();
  return useMutation({
    mutationFn: ({ id, data }: { id: string; data: Partial<CashbookEntryPayload> }) =>
      cashbookApi.update(id, data),
    onSuccess: () => {
      invalidate();
      toast.success('Cashbook entry updated');
    },
    onError: (error) => toast.error(apiErrorMessage(error, 'Failed to update entry')),
  });
};

export const useDeleteCashbookEntry = () => {
  const invalidate = useInvalidateCashbook();
  return useMutation({
    mutationFn: (id: string) => cashbookApi.delete(id),
    onSuccess: () => {
      invalidate();
      toast.success('Cashbook entry deleted and reversed');
    },
    onError: (error) => toast.error(apiErrorMessage(error, 'Failed to delete entry')),
  });
};

/** The last rate used for each currency. */
export const useLastRates = (enabled: boolean) =>
  useQuery({ queryKey: cashbookKeys.rates(), queryFn: cashbookApi.lastRates, enabled });

export const useCashTransfers = (params: { page: number; limit: number; status?: CashTransferStatus }) =>
  useQuery({ queryKey: cashbookKeys.transfers(params), queryFn: () => cashTransferApi.list(params) });

export const useCashBalances = () => useQuery({ queryKey: cashbookKeys.balances(), queryFn: cashTransferApi.balances });

const useTransferMutation = <T,>(run: (input: T) => Promise<unknown>, done: string, failed: string) => {
  const invalidate = useInvalidateCashbook();
  return useMutation({
    mutationFn: run,
    onSuccess: () => {
      invalidate();
      toast.success(done);
    },
    onError: (error) => toast.error(apiErrorMessage(error, failed)),
  });
};

export const useCreateTransfer = () =>
  useTransferMutation((data: CashTransferPayload) => cashTransferApi.create(data), 'Transfer recorded', 'Failed to record the transfer');

export const useReceiveTransfer = () =>
  useTransferMutation(
    ({ id, data }: { id: string; data: ReceiveTransferPayload }) => cashTransferApi.receive(id, data),
    'Transfer received',
    'Failed to receive the transfer',
  );

export const useCancelTransfer = () =>
  useTransferMutation((id: string) => cashTransferApi.cancel(id), 'Transfer cancelled and reversed', 'Failed to cancel the transfer');
