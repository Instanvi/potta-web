'use client';

import { PaymentsDashboardPage } from '@/components/books/PaymentsDashboardPage';

export default function Page() {
  return (
    <PaymentsDashboardPage
      side="ap"
      resourceProps={{
        resourcePath: 'ap-payments',
        title: 'AP payment',
        createLabel: 'New AP Payment',
        columns: [
          { key: 'paymentDate', label: 'Date' },
          { key: 'amount', label: 'Amount' },
          { key: 'method', label: 'Method', type: 'paymentMethod' },
          { key: 'vendorId', label: 'Vendor', type: 'vendor' },
          { key: 'billId', label: 'Bill', type: 'bill' },
          { key: 'reference', label: 'Reference' },
        ],
        fields: [
          { key: 'amount', label: 'Amount', type: 'number' },
          { key: 'paymentDate', label: 'Payment date', type: 'date' },
          { key: 'method', label: 'Method', type: 'paymentMethod' },
          { key: 'vendorId', label: 'Vendor', type: 'vendor' },
          { key: 'billId', label: 'Bill', type: 'bill' },
          { key: 'reference', label: 'Reference' },
          { key: 'applyToBill', label: 'Apply to bill', type: 'checkbox' },
          { key: 'notes', label: 'Notes', type: 'textarea' },
        ],
      }}
    />
  );
}
