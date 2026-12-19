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

/** Top bar: page title (with its module beside it) on the left, location and notifications on the right. */
export default function Navbar() {
  const pathname = usePathname();
  const search = useSearchParams().toString();
  const context = useContext(ContextData);

  if (context?.layoutMode !== 'sidebar') return null;
  const heading = getHeading(pathname, search);

  return (
    <nav className="sticky top-0 z-20 w-full border-b border-[#EEEEEE] bg-white font-sans">
      <div className="flex h-16 items-center justify-between px-3 md:px-4">
        <div className="flex min-w-0 items-baseline gap-2">
          <h1 className="truncate text-xl font-medium text-foreground first-letter:uppercase">{heading.title}</h1>
          {heading.section && (
            <span className="hidden truncate text-sm text-muted-foreground sm:inline">{heading.section}</span>
          )}
        </div>

        <div className="flex items-center gap-2">
          <LocationSwitcher />
          <NotificationBell />
        </div>
      </div>
    </nav>
  );
}
