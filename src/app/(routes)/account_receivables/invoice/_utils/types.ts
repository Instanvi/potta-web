import { ColumnDef } from "@tanstack/react-table";

export type IFilter = {
  limit: number;
  page: number;
  sortOrder?: 'ASC' | 'DESC';
  sortBy?: 'createdAt' | 'updatedAt' | 'issuedDate' | 'dueDate' | 'invoiceTotal';
  /** Exact InvoiceStatus (e.g. 'PAID'); sent in the filter body. */
  status?: string;
  search?: string;
  /** Inclusive ISO bounds for `filter.issuedDate=$btw:from,to`. */
  issuedFrom?: string;
  issuedTo?: string;
};

  export type IColumnDef<TData, TValue = unknown> = ColumnDef<TData, TValue> & {
    addBorderRight?: boolean; // Custom property
  };

export const INVOICE_PAYMENT_METHODS = [
  'CASH',
  'MOBILE_MONEY',
  'BANK_TRANSFER',
  'CREDIT_CARD',
  'ACH_TRANSAFER',
  'DIGITAL_WALLET',
  'OTHER',
] as const;

export type InvoicePaymentMethod = (typeof INVOICE_PAYMENT_METHODS)[number];

export type RecordInvoicePaymentPayload = {
  /** The same for every try of one payment, so a second click records nothing. */
  requestKey?: string;
  /** Org payment-method code from GET /payment-method. */
  paymentMethod: string;
  amount?: number;
  paymentReference?: string;
  paymentAccountId?: string;
};
