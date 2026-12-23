import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { apiErrorMessage } from '@/app/(routes)/_shared/format';
import { loadChartAccounts } from '@/lib/chart-accounts';
import { expenseKeys, expensesApi } from '../_utils/api';
import type { ExpenseInput, ExpenseListParams, PayExpenseInput } from '../_utils/types';

export const useExpenses = (params: ExpenseListParams) =>
  useQuery({
    queryKey: expenseKeys.list(params),
    queryFn: () => expensesApi.list(params),
    placeholderData: keepPreviousData,
  });

export const useChartAccounts = (enabled = true) =>
  useQuery({ queryKey: ['chart-accounts'], queryFn: loadChartAccounts, enabled });

export const useWaitingFromExpenseApp = (enabled: boolean) =>
  useQuery({ queryKey: expenseKeys.waiting, queryFn: expensesApi.waitingFromApp, enabled });

/** Expenses move money, so every screen that shows balances is refreshed after a change. */
function useExpenseMutation<T>(mutationFn: (input: T) => Promise<unknown>, done: string, failed: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn,
    onSuccess: () => {
      toast.success(done);
      void queryClient.invalidateQueries();
    },
    onError: (error) => toast.error(apiErrorMessage(error, failed)),
  });
}

export const useCreateExpense = () =>
  useExpenseMutation((data: ExpenseInput) => expensesApi.create(data), 'Expense saved', 'Could not save the expense');

export const useUpdateExpense = () =>
  useExpenseMutation(
    ({ id, data }: { id: string; data: Partial<ExpenseInput> }) => expensesApi.update(id, data),
    'Expense updated',
    'Could not update the expense',
  );

export const usePayExpense = () =>
  useExpenseMutation(
    ({ id, data }: { id: string; data: PayExpenseInput }) => expensesApi.pay(id, data),
    'Expense paid',
    'Could not pay the expense',
  );

export const useReverseExpense = () =>
  useExpenseMutation((id: string) => expensesApi.reverse(id), 'Expense reversed', 'Could not reverse the expense');

export const useDeleteExpense = () =>
  useExpenseMutation((id: string) => expensesApi.remove(id), 'Expense deleted', 'Could not delete the expense');
