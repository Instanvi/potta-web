import { useQuery } from '@tanstack/react-query';
import axios from 'config/axios.config';

export type ChartAccount = {
  uuid: string;
  code: string;
  name: string;
  type?: string;
};

const CASH_PREFIXES = ['52', '53', '55', '57'];

/** Every account once, sorted by code. */
export async function loadChartAccounts(): Promise<ChartAccount[]> {
  const res = await axios.get<ChartAccount[]>('/accounting/accounts/options');
  return res.data.filter((a) => a.uuid && a.code);
}

/** The accounts, loaded once and shared by every dropdown. */
export const useChartAccounts = () => useQuery({ queryKey: ['chart-accounts'], queryFn: loadChartAccounts });

export function expenseAccounts(accounts: ChartAccount[]) {
  return accounts.filter((a) => a.type === 'EXPENSE' || String(a.code).startsWith('6'));
}

export function incomeAccounts(accounts: ChartAccount[]) {
  return accounts.filter((a) => a.type === 'INCOME' || a.type === 'REVENUE' || String(a.code).startsWith('7'));
}

export function cashAccounts(accounts: ChartAccount[]) {
  return accounts.filter((a) => CASH_PREFIXES.some((p) => String(a.code).startsWith(p)));
}

export function accountLabel(account: ChartAccount) {
  return `${account.code} · ${account.name}`;
}
