'use client';

import { BooksResourcePage } from '@/components/books/BooksResourcePage';

export default function Page() {
  return (
    <BooksResourcePage
      resourcePath="sales-order"
      title="Sales order"
      createLabel="New Sales Order"
      createHref="/account_receivables/sales-orders/new"
      documentKind="sales_order"
      summary={{
        endpoint: '/sales-order/summary',
        title: 'Sales orders overview',
        cards: [
          { key: 'total', label: 'Total orders', noun: 'orders' },
          { key: 'open', label: 'Open', noun: 'open' },
          { key: 'fulfilled', label: 'Fulfilled', noun: 'fulfilled', tone: 'success' },
          { key: 'converted', label: 'Converted', noun: 'converted' },
        ],
      }}
      columns={[
        { key: 'customerId', label: 'Customer' },
        { key: 'status', label: 'Status' },
        { key: 'orderDate', label: 'Order date' },
        { key: 'total', label: 'Total' },
        { key: 'createdBy', label: 'Created by' },
        { key: 'fulfilledBy', label: 'Fulfilled by' },
        { key: 'convertedBy', label: 'Converted by' },
      ]}
      fields={[
        { key: 'customerId', label: 'Customer', type: 'customer' },
        { key: 'estimateId', label: 'Estimate', type: 'estimate' },
        { key: 'orderDate', label: 'Order date', type: 'date' },
        { key: 'stockReserved', label: 'Stock reserved', type: 'checkbox' },
        { key: 'notes', label: 'Notes', type: 'textarea' },
        { key: 'lines', label: 'Line items', type: 'lines' },
      ]}
    />
  );
}
