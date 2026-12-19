'use client';

import { BooksTransactionsHub } from '@/components/books/BooksTransactionsHub';

const cols = [
  { key: 'status', label: 'Status' },
  { key: 'total', label: 'Total' },
  { key: 'createdAt', label: 'Created' },
];

export default function Page() {
  return (
    <BooksTransactionsHub
      defaultTab="invoice"
      tabs={[
        {
          id: 'invoice',
          label: 'Invoices',
          path: 'invoice',
          columns: [{ key: 'invoiceNumber', label: 'Number' }, ...cols],
          summary: {
            endpoint: '/invoice/summary',
            title: 'Invoices overview',
            cards: [
              { key: 'paid', label: 'Paid', noun: 'paid', tone: 'success' },
              { key: 'pendingApproval', label: 'Pending approval', noun: 'issued' },
              { key: 'accepted', label: 'Accepted', noun: 'approved' },
              { key: 'outstanding', label: 'Outstanding', noun: 'overdue', tone: 'destructive' },
            ],
          },
        },
        {
          id: 'credit',
          label: 'Credits',
          path: 'credit-note',
          columns: [{ key: 'creditNoteNumber', label: 'Number' }, ...cols],
          summary: {
            endpoint: '/credit-note/summary',
            title: 'Credit notes overview',
            cards: [
              { key: 'total', label: 'Total credit notes', noun: 'credit notes' },
              { key: 'pending', label: 'Pending', noun: 'pending' },
              { key: 'approved', label: 'Approved', noun: 'approved', tone: 'success' },
              { key: 'refunded', label: 'Refunded', noun: 'refunded' },
            ],
          },
        },
        {
          id: 'receipt',
          label: 'Sales receipts',
          path: 'sales-receipt',
          columns: [{ key: 'receiptNumber', label: 'Number' }, ...cols],
        },
        {
          id: 'payment',
          label: 'Payments',
          path: 'ar-payments',
          columns: [
            { key: 'paymentDate', label: 'Date' },
            { key: 'amount', label: 'Amount' },
            { key: 'method', label: 'Method' },
          ],
          summary: {
            endpoint: '/ar-payments/summary',
            title: 'AR payments overview',
            cards: [
              { key: 'total', label: 'Total received', noun: 'payments' },
              { key: 'applied', label: 'Applied to invoices', noun: 'applied', tone: 'success' },
              { key: 'unapplied', label: 'Unapplied', noun: 'unapplied' },
            ],
          },
        },
      ]}
    />
  );
}
