'use client';

import { BooksResourcePage } from '@/components/books/BooksResourcePage';

export default function Page() {
  return (
    <BooksResourcePage
      resourcePath="estimate"
      title="Estimate"
      createLabel="New Estimate"
      createHref="/account_receivables/estimates/new"
      documentKind="estimate"
      summary={{
        endpoint: '/estimate/summary',
        title: 'Estimates overview',
        cards: [
          { key: 'total', label: 'Total estimates', noun: 'estimates' },
          { key: 'sent', label: 'Sent', noun: 'sent' },
          { key: 'accepted', label: 'Accepted', noun: 'accepted', tone: 'success' },
          { key: 'converted', label: 'Converted', noun: 'converted' },
        ],
      }}
      columns={[
        { key: 'customerId', label: 'Customer' },
        { key: 'status', label: 'Status' },
        { key: 'issueDate', label: 'Issue date' },
        { key: 'expiryDate', label: 'Expiry' },
        { key: 'total', label: 'Total' },
      ]}
      fields={[
        { key: 'customerId', label: 'Customer', type: 'customer' },
        { key: 'issueDate', label: 'Issue date', type: 'date' },
        { key: 'expiryDate', label: 'Expiry date', type: 'date' },
        { key: 'notes', label: 'Notes', type: 'textarea' },
        { key: 'lines', label: 'Line items', type: 'lines' },
      ]}
      actions={[
        { label: 'Convert to sales order', action: 'convert-to-sales-order', confirm: true },
        { label: 'Convert to invoice', action: 'convert-to-invoice', confirm: true },
      ]}
    />
  );
}
