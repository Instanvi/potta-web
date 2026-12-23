import { apiPaymentTerms } from '@/lib/document-api-fields';
import type { InvoicePreviewModel } from '../components/InvoicePdfPreview';

type Party = { uuid?: string; firstName?: string; lastName?: string };

export type SavedInvoice = Omit<InvoicePreviewModel, 'customer' | 'lineItems'> & {
  uuid: string;
  status?: string;
  shippingAddress?: string | null;
  customer?: (Party & { email?: string; phone?: string }) | null;
  lineItems?: Array<{
    uuid: string;
    description: string;
    quantity: number;
    unitPrice: number;
    taxRate?: number | null;
    discountRate?: number | null;
    product?: { uuid: string } | null;
    variationUuid?: string | null;
    packagePriceUuid?: string | null;
    unitUuid?: string | null;
    modifiers?: Array<{ modifierUuid: string }> | null;
  }>;
};

/** Saved dates are midnight in the server's time zone, which can read as 23:00 the day before. */
const day = (value?: string | null) => {
  const time = value ? new Date(value).getTime() : NaN;
  return Number.isNaN(time) ? '' : new Date(time + 12 * 3600_000).toISOString().slice(0, 10);
};

/** A saved invoice as the form keeps it, so opening and saving it again changes nothing. */
export function invoiceToDraft(invoice: SavedInvoice) {
  return {
    currency: invoice.currency,
    issueDate: day(invoice.issuedDate),
    dueDate: day(invoice.dueDate),
    customerName: invoice.customer?.uuid ?? '',
    invoiceNumber: invoice.invoiceNumber || invoice.invoiceId,
    billing: invoice.billingAddress ?? '',
    shipping: invoice.shippingAddress ?? '',
    note: invoice.notes ?? '',
    paymentTerms: apiPaymentTerms(invoice.paymentTerms) ?? '',
    paymentReference: invoice.paymentReference ?? '',
    paymentMethod: invoice.paymentMethod ?? '',
    payment_method: invoice.paymentMethod ?? '',
    table: (invoice.lineItems ?? []).map((line, index) => ({
      id: index + 1,
      uuid: line.product?.uuid ?? `custom-${line.uuid}`,
      productId: line.product?.uuid ?? '',
      isCustom: !line.product,
      lineKey: line.uuid,
      name: line.description ?? '',
      qty: Number(line.quantity) || 0,
      price: Number(line.unitPrice) || 0,
      tax: Number(line.taxRate) || 0,
      discountRate: Number(line.discountRate) || 0,
      variationId: line.variationUuid ?? null,
      packagePriceId: line.packagePriceUuid ?? null,
      unitId: line.unitUuid ?? null,
      modifierIds: line.modifiers?.map((modifier) => modifier.modifierUuid) ?? undefined,
    })),
  };
}
