import axios from 'config/axios.config';

export type ChartAccount = {
  uuid: string;
  code: string;
  name: string;
  type?: string;
  children?: ChartAccount[];
};

const CASH_PREFIXES = ['52', '53', '55', '57'];

export function flattenAccounts(nodes: ChartAccount[]): ChartAccount[] {
  return nodes.flatMap((n) => [n, ...flattenAccounts(n.children ?? [])]);
}

export async function loadChartAccounts(): Promise<ChartAccount[]> {
  const res = await axios.get('/accounting/accounts/tree');
  const tree: ChartAccount[] = Array.isArray(res.data) ? res.data : res.data?.data ?? [];
  return flattenAccounts(tree).filter((a) => a.uuid && a.code);
}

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
