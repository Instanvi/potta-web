'use client';

import { BooksTransactionsHub } from '@/components/books/BooksTransactionsHub';

export default function Page() {
  return (
    <BooksTransactionsHub
      defaultTab="bills"
      tabs={[
        {
          id: 'bills',
          label: 'Bills',
          path: 'bills',
          listMode: 'get',
          columns: [
            { key: 'billNumber', label: 'Number' },
            { key: 'status', label: 'Status' },
            { key: 'total', label: 'Total' },
            { key: 'dueDate', label: 'Due' },
          ],
          summary: {
            endpoint: '/bills/summary',
            title: 'Bills overview',
            cards: [
              { key: 'paid', label: 'Paid', noun: 'paid', tone: 'success' },
              { key: 'pendingApproval', label: 'Pending approval', noun: 'issued' },
              { key: 'accepted', label: 'Accepted', noun: 'approved' },
              { key: 'outstanding', label: 'Outstanding', noun: 'overdue', tone: 'destructive' },
            ],
          },
        },
        {
          id: 'expenses',
          label: 'Expenses',
          path: 'expense/transactions',
          listMode: 'get',
          columns: [
            { key: 'date', label: 'Date' },
            { key: 'merchant', label: 'Merchant' },
            { key: 'amount', label: 'Amount' },
            { key: 'status', label: 'Status' },
          ],
          summary: {
            endpoint: '/expense/transactions/summary',
            title: 'Expenses overview',
            cards: [
              { key: 'total', label: 'Total expenses', noun: 'transactions' },
              { key: 'posted', label: 'Posted', noun: 'posted', tone: 'success' },
              { key: 'pending', label: 'Pending', noun: 'pending' },
              { key: 'failed', label: 'Failed', noun: 'failed', tone: 'destructive' },
            ],
          },
        },
        {
          id: 'payments',
          label: 'AP payments',
          path: 'ap-payments',
          columns: [
            { key: 'paymentDate', label: 'Date' },
            { key: 'amount', label: 'Amount' },
            { key: 'vendorId', label: 'Vendor' },
            { key: 'billId', label: 'Bill' },
          ],
          summary: {
            endpoint: '/ap-payments/summary',
            title: 'AP payments overview',
            cards: [
              { key: 'total', label: 'Total paid', noun: 'payments' },
              { key: 'applied', label: 'Applied to bills', noun: 'applied', tone: 'success' },
              { key: 'unapplied', label: 'Unapplied', noun: 'unapplied' },
            ],
          },
        },
        {
          id: 'credits',
          label: 'Credits',
          path: 'supplier-credit',
          columns: [
            { key: 'vendorId', label: 'Vendor' },
            { key: 'creditAmount', label: 'Amount' },
            { key: 'status', label: 'Status' },
            { key: 'issueDate', label: 'Issue date' },
          ],
          summary: {
            endpoint: '/supplier-credit/summary',
            title: 'Supplier credits overview',
            cards: [
              { key: 'total', label: 'Total credits', noun: 'credits' },
              { key: 'pending', label: 'Pending', noun: 'pending' },
              { key: 'approved', label: 'Approved', noun: 'approved', tone: 'success' },
              { key: 'applied', label: 'Applied', noun: 'applied' },
            ],
          },
        },
      ]}
    />
  );
}
