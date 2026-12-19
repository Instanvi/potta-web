'use client';

import { BooksResourcePage } from '@/components/books/BooksResourcePage';

export default function Page() {
  return (
    <BooksResourcePage
      resourcePath="shipment"
      title="Shipment"
      createLabel="New Shipment"
      createHref="/inventory/shipments/new"
      documentKind="shipment"
      summary={{
        endpoint: '/shipment/summary',
        title: 'Shipments overview',
        cards: [
          { key: 'total', label: 'Total shipments', noun: 'shipments', countOnly: true },
          { key: 'packed', label: 'Packed', noun: 'packed', countOnly: true },
          { key: 'shipped', label: 'Shipped', noun: 'shipped', countOnly: true },
          { key: 'delivered', label: 'Delivered', noun: 'delivered', tone: 'success', countOnly: true },
        ],
      }}
      columns={[
        { key: 'shipDate', label: 'Ship date' },
        { key: 'status', label: 'Status' },
        { key: 'trackingNumber', label: 'Tracking' },
        { key: 'carrier', label: 'Carrier' },
        { key: 'customerId', label: 'Customer' },
      ]}
      fields={[
        { key: 'salesOrderId', label: 'Sales order', type: 'salesOrder' },
        { key: 'invoiceId', label: 'Invoice', type: 'invoice' },
        { key: 'customerId', label: 'Customer', type: 'customer' },
        { key: 'shipDate', label: 'Ship date', type: 'date' },
        { key: 'trackingNumber', label: 'Tracking number' },
        { key: 'carrier', label: 'Carrier' },
        { key: 'lines', label: 'Line items', type: 'lines' },
        { key: 'notes', label: 'Additional notes', type: 'textarea' },
        { key: 'attachments', label: 'Attachments', type: 'attachments' },
      ]}
    />
  );
}
