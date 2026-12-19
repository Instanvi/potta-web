'use client';

import React, { useContext } from 'react';
import { usePathname, useSearchParams } from 'next/navigation';
import { ContextData } from '../../../../components/providers/DataProvider';
import { LocationSwitcher } from '@potta/components/shell/location-switcher';
import { NotificationBell } from '@potta/components/shell/notification-bell';
import { getActiveModule, getActiveNavItem } from '@/lib/navigation';

const TITLE_OVERRIDES: { path: string; title: string }[] = [
  { path: '/home', title: 'Dashboard' },
  { path: '/inventory/overview', title: 'Trade Overview' },
  { path: '/account_receivables', title: 'Receivables Overview' },
  { path: '/account_receivables/transactions', title: 'Sales Transactions' },
  { path: '/account_payables/transactions', title: 'Expense Transactions' },
  { path: '/pos/sales', title: 'Sales' },
  { path: '/pos/sales/new', title: 'New Sale' },
  { path: '/account_receivables/invoice/new', title: 'New Invoice' },
  { path: '/account_receivables/recurring/new', title: 'New Recurring Invoice' },
  { path: '/account_receivables/credit/new', title: 'New Credit Note' },
  { path: '/account_receivables/sales_receipts/new', title: 'New Sales Receipt' },
  { path: '/account_receivables/vouchers/new', title: 'New Voucher' },
  { path: '/account_payables/purchase/new', title: 'New Purchase Order' },
  { path: '/settings', title: 'Settings' },
  { path: '/settings/audit-logs', title: 'Audit log' },
  { path: '/notifications', title: 'Notifications' },
];

function getHeading(pathname: string, search: string): { title: string; section?: string } {
  const override = TITLE_OVERRIDES.find((t) => pathname === t.path);
  if (override) return { title: override.title };
  const navModule = getActiveModule(pathname);
  if (!navModule) return { title: pathname.split('/')[1]?.replace(/[_-]/g, ' ') ?? '' };
  const item = getActiveNavItem(pathname, navModule.items, search);
  return item ? { title: item.title, section: navModule.title } : { title: navModule.title };
}

/** Top bar intentionally hidden so page content and overview banners sit flush at the top. */
export default function Navbar() {
  return null;
}
