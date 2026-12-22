export type ReportScopeMode = 'branch' | 'organization';

export type ReportDef = {
  id: string;
  title: string;
};

export type ReportCategory = {
  id: string;
  title: string;
  reports: ReportDef[];
};

export const DEFAULT_FAVOURITE_IDS = [
  'balance-sheet',
  'profit-and-loss',
  'money-in-out',
  'ar-ageing-summary',
  'spend_summary',
] as const;

export const REPORT_CATEGORIES: ReportCategory[] = [
  {
    id: 'business-overview',
    title: 'Business overview',
    reports: [
      { id: 'business-snapshot', title: 'Business snapshot' },
      { id: 'profit-and-loss', title: 'Profit and loss' },
      { id: 'pl-comparison', title: 'Profit and loss, two periods' },
      { id: 'pl-ytd', title: 'Profit and loss, this year and last' },
      { id: 'pl-by-month', title: 'Profit and loss by month' },
      { id: 'pl-quarterly', title: 'Profit and loss by quarter' },
      { id: 'pl-pct-income', title: 'Profit and loss as % of income' },
      { id: 'balance-sheet', title: 'Balance sheet' },
      { id: 'balance-sheet-comparison', title: 'Balance sheet, two dates' },
      { id: 'changes-in-equity', title: 'Changes in equity' },
      { id: 'cash-flows', title: 'Operating cash flows (cashbook)' },
      { id: 'money-in-out', title: 'Money in and out' },
      { id: 'money-in-out-detail', title: 'Money in and out, detail' },
      { id: 'spend_summary', title: 'Spend summary' },
    ],
  },
  {
    id: 'who-owes-you',
    title: 'Who owes you',
    reports: [
      { id: 'ar-ageing-summary', title: 'Customer balances by age' },
      { id: 'ar-ageing-detail', title: 'Open invoices' },
      { id: 'collections', title: 'Late invoices' },
      { id: 'statement-list', title: 'Customer statements' },
      { id: 'invoice-list', title: 'Invoice list' },
      { id: 'invoices-payments', title: 'Invoices and payment details' },
      { id: 'unbilled-charges', title: 'Unbilled charges' },
      { id: 'terms-list', title: 'Payment terms' },
    ],
  },
  {
    id: 'what-you-owe',
    title: 'What you owe',
    reports: [
      { id: 'ap-ageing-summary', title: 'Supplier balances by age' },
      { id: 'ap-ageing-detail', title: 'Unpaid bills' },
      { id: 'bills-payments', title: 'Bills and payment details' },
    ],
  },
  {
    id: 'sales-customers',
    title: 'Sales and customers',
    reports: [
      { id: 'sales-customer-summary', title: 'Sales by customer' },
      { id: 'sales-customer-detail', title: 'Sales by customer, detail' },
      { id: 'sales-customer-type', title: 'Sales by customer type' },
      { id: 'sales-product-summary', title: 'Sales by product' },
      { id: 'sales-product-detail', title: 'Sales by product, detail' },
      { id: 'estimates-by-customer', title: 'Estimates by customer' },
      { id: 'sales-order-list', title: 'Sales orders' },
      { id: 'open-so-customer', title: 'Open sales orders by customer' },
      { id: 'open-so-item', title: 'Open sales orders by item' },
      { id: 'customer-contact-list', title: 'Customer contacts' },
    ],
  },
  {
    id: 'expenses-vendors',
    title: 'Purchases and suppliers',
    reports: [
      { id: 'expenses-vendor-summary', title: 'Bills by supplier' },
      { id: 'purchases-vendor-detail', title: 'Bills by supplier, detail' },
      { id: 'purchases-product-detail', title: 'Purchases by product' },
      { id: 'open-po-detail', title: 'Open purchase orders' },
      { id: 'expenses_by_vendor', title: 'Spend by supplier' },
      { id: 'transaction_list_by_vendor', title: 'Spend transactions by supplier' },
      { id: 'vendor-contact-list', title: 'Supplier contacts' },
    ],
  },
  {
    id: 'inventory',
    title: 'Inventory',
    reports: [
      { id: 'inv-valuation-summary', title: 'Stock value by category' },
      { id: 'inv-valuation-detail', title: 'Stock on hand and value' },
    ],
  },
  {
    id: 'sales-tax',
    title: 'Tax',
    reports: [
      { id: 'tax-liability', title: 'Tax collected and paid' },
    ],
  },
  {
    id: 'for-my-accountant',
    title: 'For my accountant',
    reports: [
      { id: 'trial-balance', title: 'Trial balance' },
      { id: 'general-ledger', title: 'General ledger' },
      { id: 'txn-detail-account', title: 'Journal lines by account' },
      { id: 'account-activity', title: 'Account activity' },
      { id: 'account-list', title: 'Chart of accounts' },
      { id: 'income-by-account', title: 'Income by account' },
      { id: 'expenses-by-account', title: 'Expenses by account' },
      { id: 'expense-detail', title: 'Expense detail' },
      { id: 'transaction-register', title: 'Transaction register' },
      { id: 'cashflow-payments', title: 'Cashbook entries' },
      { id: 'deposit-detail', title: 'Cashbook: money in' },
      { id: 'cheque-detail', title: 'Cashbook: money out' },
      { id: 'reconciliation-reports', title: 'Bank lines to reconcile' },
      { id: 'invalid-journals', title: 'Unbalanced journals' },
      { id: 'pl-by-tag', title: 'Transactions by tag' },
      { id: 'txn-by-tag', title: 'Transactions by tag, detail' },
      { id: 'payment-method-list', title: 'Payment methods used' },
      { id: 'recurring-template-list', title: 'Recurring templates' },
      { id: 'audit-log', title: 'Audit log' },
    ],
  },
];

/** Reports that repeated another under a second name. Old links and favourites open the one kept. */
const REPORT_ALIASES: Record<string, string> = {
  'balance-sheet-acct': 'balance-sheet',
  'balance-sheet-summary': 'balance-sheet',
  'balance-sheet-detail': 'balance-sheet',
  'pl-acct': 'profit-and-loss',
  'pl-detail': 'profit-and-loss',
  'pl-by-customer': 'sales-customer-summary',
  'income-by-customer': 'sales-customer-summary',
  'txn-by-customer': 'sales-customer-detail',
  'customer-balance-summary': 'ar-ageing-summary',
  'customer-balance-detail': 'ar-ageing-detail',
  'open-invoices': 'ar-ageing-detail',
  'vendor-balance-summary': 'ap-ageing-summary',
  'vendor-balance-detail': 'ap-ageing-detail',
  'unpaid-bills': 'ap-ageing-detail',
  'unpaid_bills_summary': 'ap-ageing-detail',
  'bill-payment-list': 'bills-payments',
  'txn-by-vendor': 'purchases-vendor-detail',
  'open-po-list': 'open-po-detail',
  'purchase-list': 'open-po-detail',
  'inv-status': 'inv-valuation-detail',
  'physical-worksheet': 'inv-valuation-detail',
  'product-service-list': 'inv-valuation-detail',
  'customer-phone-list': 'customer-contact-list',
  'vendor-phone-list': 'vendor-contact-list',
  'general-ledger-list': 'general-ledger',
  'recent-transactions': 'general-ledger',
  'txn-list-date': 'general-ledger',
  'journal': 'txn-detail-account',
  'txn-list-splits': 'txn-detail-account',
  'adjusted-trial-balance': 'trial-balance',
};

export function currentReportId(id: string): string {
  return REPORT_ALIASES[id] ?? id;
}

const SCOPE_KEY = 'potta.report.scope';

export function allReports(): ReportDef[] {
  return REPORT_CATEGORIES.flatMap((c) => c.reports);
}

export function findReport(id: string): ReportDef | undefined {
  return allReports().find((r) => r.id === id);
}

export function loadReportScope(): ReportScopeMode {
  if (typeof window === 'undefined') return 'branch';
  try {
    const raw = localStorage.getItem(SCOPE_KEY);
    return raw === 'organization' ? 'organization' : 'branch';
  } catch {
    return 'branch';
  }
}

export function saveReportScope(scope: ReportScopeMode) {
  try {
    localStorage.setItem(SCOPE_KEY, scope);
  } catch {
    /* ignore */
  }
}
