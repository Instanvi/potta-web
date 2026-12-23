import axios from 'config/axios.config';
import type { Expense, ExpenseInput, ExpenseList, ExpenseListParams, PayExpenseInput } from './types';

const BASE = '/expense/transactions';

export const expensesApi = {
  list: async ({ page, limit, search, status }: ExpenseListParams): Promise<ExpenseList> => {
    const res = await axios.get(BASE, {
      params: {
        page,
        limit,
        search: search || undefined,
        'filter.status': status ? `$eq:${status}` : undefined,
      },
    });
    return res.data;
  },
  create: async (data: ExpenseInput) => (await axios.post<Expense>(`${BASE}/create`, data)).data,
  update: async (id: string, data: Partial<ExpenseInput>) => (await axios.put<Expense>(`${BASE}/${id}`, data)).data,
  pay: async (id: string, data: PayExpenseInput) => (await axios.post<Expense>(`${BASE}/${id}/pay`, data)).data,
  reverse: async (id: string) => (await axios.post<Expense>(`${BASE}/${id}/reverse`)).data,
  remove: async (id: string) => {
    await axios.delete(`${BASE}/${id}`);
  },
  /** Payments made in the expense web and mobile apps that nobody has reviewed yet. */
  waitingFromApp: async (): Promise<number> => {
    const res = await axios.get('/accounting/integration-transactions', {
      params: { source: 'expense', status: 'new', page: 1, limit: 1 },
    });
    return Number(res.data?.meta?.totalItems ?? 0);
  },
};

export const expenseKeys = {
  all: ['expenses'] as const,
  list: (params: ExpenseListParams) => ['expenses', 'list', params] as const,
  waiting: ['expenses', 'waiting-from-app'] as const,
};
