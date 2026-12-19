'use client';

import { BooksResourcePage } from '@/components/books/BooksResourcePage';

export default function Page() {
  return (
    <BooksResourcePage
      resourcePath="item-receipt"
      title="Item receipt"
      createLabel="New Item Receipt"
      createHref="/inventory/receipts/new"
      documentKind="item_receipt"
      summary={{
        endpoint: '/item-receipt/summary',
        title: 'Item receipts overview',
        cards: [
          { key: 'total', label: 'Total receipts', noun: 'receipts', countOnly: true },
          { key: 'draft', label: 'Draft', noun: 'draft', countOnly: true },
          { key: 'posted', label: 'Posted', noun: 'posted', tone: 'success', countOnly: true },
          { key: 'void', label: 'Void', noun: 'void', countOnly: true },
        ],
      }}
      columns={[
        { key: 'purchaseOrderId', label: 'PO' },
        { key: 'vendorId', label: 'Vendor' },
        { key: 'status', label: 'Status' },
        { key: 'receivedDate', label: 'Received' },
      ]}
      fields={[
        { key: 'purchaseOrderId', label: 'Purchase order', type: 'purchaseOrder' },
        { key: 'vendorId', label: 'Vendor', type: 'vendor' },
        { key: 'receivedDate', label: 'Received date', type: 'date' },
        { key: 'postInventory', label: 'Post inventory', type: 'checkbox' },
        { key: 'lines', label: 'Received items', type: 'lines' },
        { key: 'notes', label: 'Additional notes', type: 'textarea' },
        { key: 'attachments', label: 'Attachments', type: 'attachments' },
      ]}
      actions={[
        { label: 'Post inventory', action: 'post-inventory', confirm: true },
      ]}
    />
  );
}
