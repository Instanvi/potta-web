import type { ListMeta } from '@/hooks/use-server-pagination';

export type ExpenseStatus = 'posted' | 'unpaid' | 'reversed' | 'pending' | 'failed';

export type Expense = {
  uuid: string;
  date: string | null;
  transactionDate?: string | null;
  merchant?: string | null;
  description: string;
  amount: number | string;
  currency: string;
  category?: string | null;
  /** `credit` is money received back. */
  type: 'debit' | 'credit';
  status: ExpenseStatus;
  reference?: string | null;
  notes?: string | null;
  expenseAccountId?: string | null;
  paymentAccountId?: string | null;
};

export type ExpenseInput = {
  description: string;
  amount: number;
  transactionDate?: string;
  merchant?: string;
  category?: string;
  type?: 'debit' | 'credit';
  reference?: string;
  notes?: string;
  expenseAccountId?: string;
  paymentAccountId?: string;
  payNow?: boolean;
};

export type PayExpenseInput = { paymentAccountId?: string; paymentDate?: string; reference?: string };

export type ExpenseListParams = { page: number; limit: number; search?: string; status?: string };
export type ExpenseList = { data: Expense[]; meta: ListMeta };

/** Each category has a chart account on the server. Keep in line with CATEGORY_CODES in potta-backend. */
export const EXPENSE_CATEGORIES = [
  'Transport and travel',
  'Office supplies',
  'Water and electricity',
  'Rent',
  'Repairs and maintenance',
  'Insurance',
  'Consulting and fees',
  'Goods for resale',
  'Taxes and duties',
  'Salaries and wages',
  'Other',
];

export const EXPENSE_STATUS: Record<ExpenseStatus, { label: string; tone: 'success' | 'warning' | 'danger' | 'neutral' }> = {
  posted: { label: 'Paid', tone: 'success' },
  unpaid: { label: 'To pay', tone: 'warning' },
  reversed: { label: 'Reversed', tone: 'neutral' },
  pending: { label: 'Not posted', tone: 'warning' },
  failed: { label: 'Not posted', tone: 'danger' },
};

/** Entered but not settled, so it can still be paid. */
export const canPay = (e: Expense) => e.status === 'unpaid' || e.status === 'pending' || e.status === 'failed';
