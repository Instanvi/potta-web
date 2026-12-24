import type { Icon } from '@phosphor-icons/react';
import { APP_ICONS } from '@/components/app-icon';
import {
  ArrowsClockwise,
  Bank,
  Bell,
  BookOpen,
  Books,
  Buildings,
  ChartLineUp,
  ChartPieSlice,
  ClockCounterClockwise,
  Coins,
  FileText,
  Gift,
  GearSix,
  Handshake,
  House,
  Invoice,
  ListBullets,
  Lock,
  Notebook,
  Package,
  Percent,
  Receipt,
  SealCheck,
  ShoppingCart,
  SlidersHorizontal,
  Storefront,
  Target,
  Truck,
  Users,
  Wallet,
} from '@phosphor-icons/react';

export interface NavTab {
  title: string;
  href: string;
}

export interface NavItem {
  title: string;
  href: string;
  icon: Icon;
  /** Payroll-expense SVG (APP_ICONS) shown in the sidebar; falls back to `icon`. */
  appIcon?: string;
  /** Exact match only (module home links). */
  exact?: boolean;
  /** Closely related pages that share this menu entry, shown as tabs above the page. */
  tabs?: NavTab[];
}

export interface NavModule {
  id: string;
  title: string;
  icon: Icon;
  /** Rail position: modules first, utility modules (Settings) pinned to the bottom. */
  placement?: 'top' | 'bottom';
  /** Paths that belong here besides the ones its items link to. Longest match wins. */
  matchPrefixes: string[];
  items: NavItem[];
}

/**
 * One entry per job, never two entries for the same page. Pages that are part of one job share an
 * entry and become its tabs. Only add an overview where it answers a question the lists do not.
 */
export const NAV_MODULES: NavModule[] = [
  {
    id: 'home',
    title: 'Home',
    icon: House,
    matchPrefixes: ['/home', '/dashboards'],
    items: [
      { title: 'Summary', href: '/home', icon: House, appIcon: APP_ICONS.analytics, exact: true },
      { title: 'My dashboards', href: '/dashboards', icon: ChartPieSlice },
    ],
  },
  {
    id: 'pos',
    title: 'Point of sale',
    icon: Storefront,
    matchPrefixes: ['/pos'],
    items: [
      { title: 'Register', href: '/pos', icon: Storefront, appIcon: APP_ICONS.shoppingCart, exact: true },
      { title: 'Sales', href: '/pos/sales', icon: ShoppingCart, appIcon: APP_ICONS.transactions },
      { title: 'Till count', href: '/pos/till', icon: Coins, appIcon: APP_ICONS.money },
      { title: 'Till sync', href: '/pos/sync', icon: ArrowsClockwise },
    ],
  },
  {
    id: 'ar',
    title: 'Receivables',
    icon: FileText,
    matchPrefixes: ['/account_receivables', '/customers', '/contacts'],
    items: [
      { title: 'Overview', href: '/account_receivables', icon: ChartPieSlice, appIcon: APP_ICONS.analytics, exact: true },
      {
        title: 'Invoices',
        href: '/account_receivables/invoice',
        icon: FileText,
        tabs: [
          { title: 'Invoices', href: '/account_receivables/invoice' },
          { title: 'Recurring', href: '/account_receivables/recurring' },
          { title: 'Sales receipts', href: '/account_receivables/sales_receipts' },
          { title: 'Credit notes', href: '/account_receivables/credit' },
        ],
      },
      {
        title: 'Payments received',
        href: '/account_receivables/payments',
        icon: Wallet,
        tabs: [
          { title: 'Payments', href: '/account_receivables/payments' },
          { title: 'Deposits', href: '/account_receivables/deposits' },
        ],
      },
      {
        title: 'Quotes and orders',
        href: '/account_receivables/estimates',
        icon: ShoppingCart,
        tabs: [
          { title: 'Estimates', href: '/account_receivables/estimates' },
          { title: 'Sales orders', href: '/account_receivables/sales-orders' },
        ],
      },
      {
        title: 'Customers',
        href: '/account_receivables/contacts',
        icon: Users,
        appIcon: APP_ICONS.people,
        tabs: [
          { title: 'Customers', href: '/account_receivables/contacts' },
          { title: 'Credit limits', href: '/account_receivables/customer-credit' },
        ],
      },
      {
        title: 'Deals',
        href: '/account_receivables/opportunities',
        icon: Handshake,
        tabs: [
          { title: 'Opportunities', href: '/account_receivables/opportunities' },
          { title: 'Proposals', href: '/account_receivables/proposals' },
          { title: 'Contracts', href: '/account_receivables/contracts' },
        ],
      },
      { title: 'Vouchers', href: '/account_receivables/vouchers', icon: Gift },
    ],
  },
  {
    id: 'ap',
    title: 'Payables',
    icon: Invoice,
    matchPrefixes: ['/account_payables', '/vendors'],
    items: [
      {
        title: 'Bills',
        href: '/account_payables/bills',
        icon: Invoice,
        appIcon: APP_ICONS.bills,
        tabs: [
          { title: 'Bills', href: '/account_payables/bills' },
          { title: 'Supplier credits', href: '/account_payables/credits' },
          { title: 'Deposits paid', href: '/account_payables/deposits' },
        ],
      },
      { title: 'Expenses', href: '/account_payables/expenses', icon: Receipt },
      { title: 'Suppliers', href: '/account_payables/contacts', icon: Users, appIcon: APP_ICONS.people },
    ],
  },
  {
    id: 'inventory',
    title: 'Inventory',
    icon: Package,
    matchPrefixes: ['/inventory', '/pos/inventory'],
    items: [
      {
        title: 'Products',
        href: '/inventory',
        icon: Package,
        exact: true,
        tabs: [
          { title: 'Products', href: '/inventory' },
          { title: 'Categories', href: '/inventory/categories' },
          { title: 'Attributes', href: '/inventory/attributes' },
          { title: 'Units', href: '/inventory/units' },
          { title: 'Modifiers', href: '/inventory/modifiers' },
        ],
      },
      {
        title: 'Stock changes',
        href: '/inventory/adjustments',
        icon: SlidersHorizontal,
        tabs: [
          { title: 'Adjustments', href: '/inventory/adjustments' },
          { title: 'Returns', href: '/inventory/returns' },
        ],
      },
      {
        title: 'Purchasing',
        href: '/account_payables/purchase',
        icon: ShoppingCart,
        appIcon: APP_ICONS.shoppingCart,
        tabs: [
          { title: 'Purchase orders', href: '/account_payables/purchase' },
          { title: 'Goods received', href: '/inventory/receipts' },
        ],
      },
      { title: 'Shipments', href: '/inventory/shipments', icon: Truck },
    ],
  },
  {
    id: 'accounting',
    title: 'Accounting',
    icon: Books,
    matchPrefixes: ['/accounting'],
    items: [
      { title: 'Chart of accounts', href: '/accounting', icon: Books, appIcon: APP_ICONS.budget, exact: true },
      {
        title: 'Journals',
        href: '/accounting/journals',
        icon: Notebook,
        tabs: [
          { title: 'Journal entries', href: '/accounting/journals' },
          { title: 'Transactions', href: '/accounting/transactions' },
          { title: 'Recurring', href: '/accounting/recurring' },
          { title: 'From other apps', href: '/accounting/integration-transactions' },
        ],
      },
      { title: 'Ledger', href: '/accounting/ledger', icon: BookOpen },
      { title: 'Fixed assets', href: '/accounting/assets', icon: Buildings },
      {
        title: 'Projects and team',
        href: '/accounting/projects',
        icon: Target,
        tabs: [
          { title: 'Projects', href: '/accounting/projects' },
          { title: 'Employees', href: '/accounting/employees' },
        ],
      },
      {
        title: 'Open and close',
        href: '/accounting/period-close',
        icon: Lock,
        tabs: [
          { title: 'Period close', href: '/accounting/period-close' },
          { title: 'Opening balances', href: '/accounting/opening-balances' },
        ],
      },
    ],
  },
  {
    id: 'treasury',
    title: 'Banking',
    icon: Bank,
    matchPrefixes: ['/treasury'],
    items: [
      { title: 'Bank accounts', href: '/treasury/bank-accounts', icon: Bank, appIcon: APP_ICONS.piggyBank },
      {
        title: 'Bank activity',
        href: '/accounting/bank-transactions',
        icon: ListBullets,
        appIcon: APP_ICONS.transactions,
        tabs: [
          { title: 'Transactions', href: '/accounting/bank-transactions' },
          { title: 'Reconcile', href: '/accounting/reconcile' },
          { title: 'Rules', href: '/accounting/rules' },
        ],
      },
      { title: 'Cashbook', href: '/accounting/cashbook', icon: Coins, appIcon: APP_ICONS.money },
    ],
  },
  {
    id: 'tax',
    title: 'Tax',
    icon: Percent,
    matchPrefixes: ['/tax'],
    items: [
      { title: 'Tax rates', href: '/accounting/taxes', icon: Percent, appIcon: APP_ICONS.taxes },
      {
        title: 'Tax returns',
        href: '/tax/filings/prepare',
        icon: SealCheck,
        tabs: [
          { title: 'Prepare', href: '/tax/filings/prepare' },
          { title: 'Submit and pay', href: '/tax/filings/submit' },
        ],
      },
    ],
  },
  {
    id: 'reports',
    title: 'Reports',
    icon: ChartLineUp,
    matchPrefixes: ['/reports'],
    items: [
      { title: 'All reports', href: '/reports', icon: ChartLineUp, appIcon: APP_ICONS.report, exact: true },
      { title: 'Profit and loss', href: '/reports/view/profit-and-loss', icon: ChartLineUp },
      { title: 'Balance sheet', href: '/reports/view/balance-sheet', icon: Books },
      { title: 'Customers owing', href: '/reports/view/ar-ageing-summary', icon: FileText },
      { title: 'Suppliers owed', href: '/reports/view/ap-ageing-summary', icon: Invoice },
    ],
  },
  {
    id: 'settings',
    title: 'Settings',
    icon: GearSix,
    placement: 'bottom',
    matchPrefixes: ['/settings', '/notifications'],
    items: [
      { title: 'Document design', href: '/settings/document-appearance', icon: FileText },
      { title: 'Payment methods', href: '/accounting/payment-methods', icon: Coins },
      { title: 'Notifications', href: '/notifications', icon: Bell },
      { title: 'Audit log', href: '/settings/audit-logs', icon: ClockCounterClockwise },
    ],
  },
];

const itemPaths = (item: NavItem) => (item.tabs ?? [item]).map((t) => t.href);
const under = (pathname: string, path: string) => pathname === path || pathname.startsWith(`${path}/`);

export function getActiveModule(pathname: string): NavModule | null {
  let best: { module: NavModule; len: number } | null = null;
  for (const m of NAV_MODULES) {
    for (const p of [...m.matchPrefixes, ...m.items.flatMap(itemPaths)]) {
      if (under(pathname, p) && (!best || p.length > best.len)) best = { module: m, len: p.length };
    }
  }
  return best?.module ?? null;
}

/** The item whose page, or one of whose tabs, is open. The longest path wins. */
export function getActiveNavItem(pathname: string, items: NavItem[]): NavItem | null {
  let best: { item: NavItem; len: number } | null = null;
  for (const item of items) {
    for (const p of itemPaths(item)) {
      const match = item.exact && p === item.href ? pathname === p : under(pathname, p);
      if (match && (!best || p.length > best.len)) best = { item, len: p.length };
    }
  }
  return best?.item ?? null;
}

/** Menu for this user: tabs and items they cannot open are left out, and items open on a page they can. */
export function visibleModules(canOpen: (path: string) => boolean): NavModule[] {
  return NAV_MODULES.map((m) => ({
    ...m,
    items: m.items.flatMap((item) => {
      if (!item.tabs) return canOpen(item.href) ? [item] : [];
      const tabs = item.tabs.filter((t) => canOpen(t.href));
      return tabs.length ? [{ ...item, tabs, href: tabs[0].href }] : [];
    }),
  })).filter((m) => m.items.length > 0);
}
