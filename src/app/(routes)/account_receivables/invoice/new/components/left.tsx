'use client'; // For Next.js 13+ App Directory
import Input from '@potta/components/input';
import { useContext, useState, useEffect, useRef, useCallback } from 'react';
import DynamicTable from './newtableInvoice';
import { ContextData } from '@potta/components/providers/DataProvider';
import useGetAllCustomers from '@potta/app/(routes)/customers/hooks/useGetAllCustomers';
import SliderCustomer from '@potta/app/(routes)/customers/components/customerSlider';
import Select from '@potta/components/select';
import { Customer } from '@potta/app/(routes)/customers/utils/types';
import TextArea from '@potta/components/textArea';
import { toast } from 'sonner';
import { DatePicker } from '@potta/components/ui/date-picker';
import { useRouter } from 'next/navigation';
import useCreateInvoice from '../../_hooks/useCreateInvoice';
import useSendInvoice from '../../_hooks/useSendInvoice';
import useUpdateInvoice from '../../_hooks/useUpdateInvoice';
import type { SavedInvoice } from '../../_utils/invoice-draft';
import SearchableSelect from '@potta/components/searchableSelect';
import PaymentMethodSelect from '@potta/components/payment-method-select';
import {
  validateInvoiceForm,
  fieldSchemas,
} from '../validations/invoiceValidation';
import {
  DocumentBalanceDue,
  DocumentFormCard,
  DocumentFormFooter,
  DocumentFormShell,
  DocumentFooterLink,
  DocumentSectionTitle,
} from '@potta/components/document-form-layout';
import { Button as ShadcnButton } from '@/components/shadcn/button';
import {
  GeneratedNumberField,
  generateDocumentNumber,
  withDocumentAcronym,
} from '@potta/components/generated-number-field';
import {
  formatOrgAddress,
  orgDisplayName,
  useOrganizationProfile,
} from '@/hooks/use-organization-profile';
import { formatPartyAddress } from '@/lib/party-address';
import { useCustomerAddressFill } from '@/hooks/use-customer-address';
import { today, toDateInput } from '@potta/app/(routes)/_shared/format';
import { apiPaymentTerms, withOptionalDocumentFields } from '@/lib/document-api-fields';
import { documentTotals } from '@/lib/document-totals';

// Import Option interface from SearchableSelect to avoid conflicts
import type { Option as SearchableSelectOption } from '@potta/components/searchableSelect';
import { DocumentReader, type AppliedReading } from '@/components/document-reading/DocumentReader';
import { readingChecks } from '@/components/document-reading/checks';
import { DEFAULT_LINE_TAX_RATE } from '@/components/product-lines/DocumentLinesEditor';
import { bestMatch } from '@/lib/document-reading/match';
import type { ReadDocument } from '@/lib/document-reading/types';

const termsToDays = (terms: string) => {
  if (/due on receipt/i.test(terms)) return 0;
  const match = terms.match(/net\s+(\d+)/i);
  return match ? Number(match[1]) : 30;
};

const addDays = (date: string, days: number) => {
  const d = new Date(`${date}T00:00:00`);
  d.setDate(d.getDate() + days);
  return toDateInput(d);
};

interface TableItem {
  name: string;
  qty: number;
  price: number;
  tax: number;
  productId: string;
  uuid: string;
  id: number;
  isCustom?: boolean;
  discountRate?: number;
  variationId?: string | null;
  packagePriceId?: string | null;
  unitId?: string | null;
  modifierIds?: string[];
}

interface LineItemsDto {
  description: string;
  quantity: number;
  discountCap: number;
  discountType: string;
  unitPrice: number;
  taxRate: number;
  discountRate: number;
  productId?: string;
  variationId?: string;
  packagePriceId?: string;
  unitId?: string;
  modifierIds?: string[];
}

type FormError = {
  message?: string;
  response?: { data?: { message?: string | string[] } };
};

/** Which field a server message is about. The first match wins. */
const SERVER_FIELDS: Array<[RegExp, keyof ValidationErrors]> = [
  [/line ?item|lineItems|inventory|product/i, 'lineItems'],
  [/customer/i, 'customerName'],
  [/dueDate/i, 'dueDate'],
  [/issue(d)?Date/i, 'issueDate'],
  [/currency/i, 'currency'],
  [/paymentMethod/i, 'paymentMethod'],
  [/paymentReference/i, 'paymentReference'],
  [/paymentTerms/i, 'paymentTerms'],
  [/billingAddress/i, 'billingAddress'],
  [/shippingAddress/i, 'shippingAddress'],
  [/notes/i, 'notes'],
];

const serverMessages = (error: FormError): string[] =>
  [error?.response?.data?.message ?? error?.message ?? 'Unknown error'].flat();

const customerLabel = (customer: { uuid: string; firstName?: string | null; lastName?: string | null; customerId?: unknown }) =>
  [customer.firstName, customer.lastName].filter(Boolean).join(' ') ||
  `Customer ${customer.customerId || customer.uuid.slice(0, 8)}`;

const scrollToFirstError = () =>
  requestAnimationFrame(() =>
    document.querySelector('.error-field')?.scrollIntoView({ behavior: 'smooth', block: 'center' }),
  );

// Add validation errors interface
interface ValidationErrors {
  // Basic Information Section
  issueDate?: string;
  dueDate?: string;
  customerName?: string;
  customerEmail?: string;
  currency?: string;

  // Address Section
  billingAddress?: string;
  shippingAddress?: string;

  // Line Items Section
  lineItems?: string;

  // Payment Section
  paymentMethod?: string;
  paymentReference?: string;
  paymentTerms?: string;

  // Notes Section
  notes?: string;

  // General Section Errors
  basicInfo?: string;
  addresses?: string;
  payment?: string;
}

interface LeftProps {
  initialInvoiceType?: string | null;
  isEditMode?: boolean;
  originalInvoice?: SavedInvoice;
  onSave?: () => void;
  onOpenPreview?: () => void;
  /** @deprecated Prefer onOpenPreview */
  onTogglePreview?: () => void;
  showPreview?: boolean;
  /** The file the form was filled in from, to show beside it. */
  onSource?: (file: File | null) => void;
}

const Left = ({
  initialInvoiceType,
  isEditMode = false,
  originalInvoice,
  onSave,
  onOpenPreview,
  onTogglePreview,
  onSource,
}: LeftProps) => {
  const context = useContext(ContextData);
  const router = useRouter();
  // Filled when an invoice is being edited, empty for a new one.
  const [saved] = useState<Record<string, any>>(() => context?.data ?? {});
  const [selectedPaymentMethod, setSelectedPaymentMethod] =
    useState<string>(saved.paymentMethod || 'BANK_TRANSFER');
  const { data, isLoading: customersLoading } = useGetAllCustomers({
    page: 1,
    limit: 100,
  });
  const customers: Customer[] = data?.data || [];
  const [issueDate, setIssueDate] = useState<string>(() => saved.issueDate || today());
  const [dueDate, setDueDate] = useState<string>(() => saved.dueDate || addDays(today(), 30));
  const [invoice, setInvoice] = useState('Invoice');
  /** The customer's uuid. */
  const [customerName, setCustomerName] = useState<string>(saved.customerName || '');
  const [invoiceNumber, setInvoiceNumber] = useState<string>(
    () => saved.invoiceNumber || generateDocumentNumber('INV'),
  );
  const [currency, setCurrency] = useState<string>(saved.currency || 'XAF');
  const [invoiceType, setInvioceType] = useState(
    initialInvoiceType ? mapTypeToLabel(initialInvoiceType) : 'Invoice'
  );
  const [invoiceTypeDisabled, setInvoiceTypeDisabled] = useState(
    !!initialInvoiceType
  );
  const [billingAddress, setBillingAddress] = useState<string>(saved.billing || '');
  const [shippingAddress, setShippingAddress] = useState<string>(saved.shipping || '');
  const [note, setNote] = useState<string>(saved.note || '');
  const [paymentTerms, setPaymentTerms] = useState<string>(
    isEditMode ? saved.paymentTerms || '' : 'Net 30 days',
  );
  const [paymentReference, setPaymentReference] = useState<string>(saved.paymentReference || '');
  const [customerEmail, setCustomerEmail] = useState(originalInvoice?.customer?.email || '');
  const [isAddCustomerDrawer, setIsAddCustomerDrawer] = useState(false);
  const [errors, setErrors] = useState<ValidationErrors>({});
  const [saving, setSaving] = useState<'save' | 'send' | null>(null);
  const { data: org } = useOrganizationProfile();
  const sellerName = orgDisplayName(org) || 'Your organization';
  const sellerAddressLines = formatOrgAddress(org);

  /** While editing, the saved addresses stay until another customer is chosen. */
  const keepAddressOf = useRef(originalInvoice?.customer?.uuid ?? '');

  const editedCustomer = originalInvoice?.customer;
  const customerOptions: SearchableSelectOption[] = [
    // The list holds the latest customers only, so the invoice's own customer may be missing from it.
    ...(editedCustomer?.uuid && !customers.some((customer) => customer.uuid === editedCustomer.uuid)
      ? [{ label: customerLabel({ ...editedCustomer, uuid: editedCustomer.uuid }), value: editedCustomer.uuid }]
      : []),
    ...customers.map((customer) => ({ label: customerLabel(customer), value: customer.uuid })),
  ];

  // Map URL type param to select label
  function mapTypeToLabel(type: string) {
    switch (type.toLowerCase()) {
      case 'invoice':
        return 'Invoice';
      case 'proforma':
      case 'proformainvoice':
        return 'Performa Invoice';
      case 'prepayment':
      case 'prepaymentinvoice':
        return 'Prepayment Invoice';
      default:
        return 'Invoice';
    }
  }

  // Map display labels to API values
  function mapInvoiceTypeToApiValue(displayType: string): string {
    switch (displayType) {
      case 'Invoice':
        return 'INVOICE';
      case 'Performa Invoice':
        return 'PROFORMA_INVOICE';
      case 'Prepayment Invoice':
        return 'PREPAYMENT_INVOICE';
      default:
        return 'INVOICE';
    }
  }

  // If the initialInvoiceType changes (shouldn't, but for safety), update state
  useEffect(() => {
    if (initialInvoiceType) {
      setInvioceType(mapTypeToLabel(initialInvoiceType));
      setInvoiceTypeDisabled(true);
    }
  }, [initialInvoiceType]);

  const lines = context?.data?.table;
  useEffect(() => {
    if (lines?.length) setErrors((prev) => (prev.lineItems ? { ...prev, lineItems: undefined } : prev));
  }, [lines]);

  // Copy filled invoice data into the form. The provider starts as an empty
  // array, and publishing the invoice number stores a partial object — only
  // apply fields that are actually present so defaults stay selected.
  useEffect(() => {
    const source = context?.data;
    if (!source || Array.isArray(source)) return;
    if (source.issueDate) setIssueDate(source.issueDate);
    if (source.dueDate) setDueDate(source.dueDate);
    if (source.billing) setBillingAddress(source.billing);
    if (source.shipping) setShippingAddress(source.shipping);
    if (source.note) setNote(source.note);
    if (source.paymentTerms) setPaymentTerms(source.paymentTerms);
    if (source.paymentReference) setPaymentReference(source.paymentReference);
    if (source.invoiceNumber) {
      const number = String(source.invoiceNumber);
      setInvoiceNumber(isEditMode ? number : withDocumentAcronym(number, 'INV'));
    }
    if (source.currency) setCurrency(source.currency);
    if (source.invoiceType) setInvioceType(source.invoiceType);
  }, [context?.data, isEditMode]);

  // Seed the preview with form defaults (number, dates, terms, currency, payment).
  useEffect(() => {
    if (!context?.setData) return;
    context.setData((prevData: any) => {
      const next = { ...prevData };
      if (!String(prevData?.invoiceNumber || '').trim()) next.invoiceNumber = invoiceNumber;
      if (!prevData?.issueDate) next.issueDate = issueDate;
      if (!prevData?.dueDate) next.dueDate = dueDate;
      if (!prevData?.paymentTerms) next.paymentTerms = paymentTerms;
      if (!prevData?.invoiceType) next.invoiceType = invoiceType;
      if (!prevData?.currency) next.currency = currency;
      if (!prevData?.paymentMethod && !prevData?.payment_method) {
        next.paymentMethod = selectedPaymentMethod;
        next.payment_method = selectedPaymentMethod;
      }
      return next;
    });
    // Only on first mount for defaults; later edits go through handleInputChange.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handleInputChange = async (key: string, value: any) => {
    // Clear error for this field if it exists
    if (errors[key as keyof ValidationErrors]) {
      setErrors((prev) => ({ ...prev, [key]: undefined }));
    }

    // Real-time validation for specific fields
    if (fieldSchemas[key as keyof typeof fieldSchemas]) {
      try {
        await fieldSchemas[key as keyof typeof fieldSchemas].validate(value);
        // Clear error if validation passes
        setErrors((prev) => ({ ...prev, [key]: undefined }));
      } catch (error: any) {
        // Set error if validation fails
        setErrors((prev) => ({ ...prev, [key]: error.message }));
      }
    }

    // Update local state
    let nextIssueDate = issueDate;
    let nextDueDate = dueDate;
    let nextPaymentTerms = paymentTerms;

    switch (key) {
      case 'issueDate':
        nextIssueDate = value;
        setIssueDate(value);
        nextDueDate = addDays(value || today(), termsToDays(paymentTerms));
        setDueDate(nextDueDate);
        break;
      case 'dueDate':
        nextDueDate = value;
        setDueDate(value);
        break;
      case 'invoice':
        setInvoice(value);
        break;
      case 'invoiceNumber':
        setInvoiceNumber(value);
        break;
      case 'customerName':
        setCustomerName(value);
        break;
      case 'currency':
        setCurrency(value);
        break;
      case 'note':
        setNote(value);
        break;
      case 'invoiceType':
        setInvioceType(value);
        break;
      case 'billing':
        setBillingAddress(value);
        break;
      case 'shipping':
        setShippingAddress(value);
        break;
      case 'paymentReference':
        setPaymentReference(value);
        break;
      case 'paymentTerms':
        nextPaymentTerms = value;
        setPaymentTerms(value);
        nextDueDate = addDays(issueDate || today(), termsToDays(value));
        setDueDate(nextDueDate);
        break;
      default:
        break;
    }
    // Update context data
    context?.setData((prevData: any) => ({
      ...prevData,
      [key]: value,
      ...(key === 'issueDate' || key === 'paymentTerms'
        ? { issueDate: nextIssueDate, dueDate: nextDueDate, paymentTerms: nextPaymentTerms }
        : null),
    }));
  };

  const handlePaymentMethodChange = (code: string) => {
    setSelectedPaymentMethod(code);

    if (errors.paymentMethod) {
      setErrors((prev) => ({ ...prev, paymentMethod: undefined }));
    }

    context?.setData((prevData: any) => ({
      ...prevData,
      payment_method: code,
      paymentMethod: code,
    }));
  };

  const validateForm = async () => {
    const tableData: TableItem[] = context?.data?.table || [];

    const formData = {
      issueDate,
      dueDate,
      customerName,
      currency,
      invoiceNumber,
      invoiceType,
      billingAddress,
      shippingAddress,
      lineItems: tableData,
      paymentMethod: selectedPaymentMethod,
      paymentReference,
      paymentTerms,
      notes: note,
    };

    const result = await validateInvoiceForm(formData);

    if (!result.isValid) {
      setErrors(result.errors as ValidationErrors);
      return false;
    }

    setErrors({});
    return true;
  };
  const createMutation = useCreateInvoice();
  const updateMutation = useUpdateInvoice(originalInvoice?.uuid || '');
  const sendMutation = useSendInvoice();

  const linesForApi = (): LineItemsDto[] =>
    ((context?.data?.table || []) as TableItem[]).map((item) => ({
      description: item.name,
      quantity: Number(item.qty),
      discountCap: 0,
      discountType: 'PERCENTAGE_WITH_CAP',
      unitPrice: Number(item.price),
      taxRate: Number(item.tax) || 0,
      discountRate: Number(item.discountRate) || 0,
      // Free-text lines have no product
      ...(item.uuid && !item.isCustom && !String(item.uuid).startsWith('custom-')
        ? {
            productId: item.uuid,
            variationId: item.variationId || undefined,
            packagePriceId: item.packagePriceId || undefined,
            unitId: item.unitId || undefined,
            modifierIds: item.modifierIds?.length ? item.modifierIds : undefined,
          }
        : {}),
    }));

  const showServerErrors = (error: FormError) => {
    const messages = serverMessages(error);
    const fields: ValidationErrors = {};
    for (const message of messages) {
      const field = SERVER_FIELDS.find(([pattern]) => pattern.test(message))?.[1];
      if (field) fields[field] = message;
    }
    setErrors(fields);
    toast.error(`Invoice not saved: ${messages[0]}`);
    scrollToFirstError();
  };

  /** Save only saves. The customer is emailed from "Save and send" alone. */
  const handleSaveInvoice = async (andSend = false) => {
    if (saving) return;
    const isValid = await validateForm();
    const to = resolvedEmail.trim();
    if (andSend && !/^\S+@\S+\.\S+$/.test(to)) {
      setErrors((prev) => ({ ...prev, customerEmail: 'Enter an email address to send the invoice to' }));
      scrollToFirstError();
      return;
    }
    if (!isValid) {
      scrollToFirstError();
      return;
    }

    const fields = {
      issuedDate: issueDate,
      dueDate,
      currency,
      paymentMethod: selectedPaymentMethod || undefined,
      customerId: customerName,
      lineItems: linesForApi(),
    };

    setSaving(andSend ? 'send' : 'save');
    try {
      let invoiceId = originalInvoice?.uuid;
      if (invoiceId) {
        // Every field is sent, so a text the user emptied is emptied on the invoice too.
        await updateMutation.mutateAsync({
          ...fields,
          invoiceNumber: invoiceNumber.trim(),
          paymentReference,
          billingAddress,
          shippingAddress,
          paymentTerms: apiPaymentTerms(paymentTerms) ?? null,
          notes: note,
        });
      } else {
        const created = await createMutation.mutateAsync(
          withOptionalDocumentFields(
            {
              ...fields,
              invoiceType: mapInvoiceTypeToApiValue(invoiceType),
              invoiceNumber: withDocumentAcronym(invoiceNumber, 'INV'),
              paymentReference: paymentReference || undefined,
            },
            { shippingAddress, billingAddress, paymentTerms, notes: note },
          ) as never,
        );
        invoiceId = created?.uuid;
      }

      if (andSend && invoiceId) {
        try {
          await sendMutation.mutateAsync({ invoiceId, data: { channel: 'email', to } });
          toast.success(`Invoice saved and sent to ${to}`);
        } catch (error) {
          toast.error(`Invoice saved, but not sent: ${serverMessages(error as FormError)[0]}`);
        }
      } else {
        toast.success('Invoice saved');
      }

      if (isEditMode) onSave?.();
      else router.push('/account_receivables/invoice');
    } catch (error) {
      showServerErrors(error as FormError);
    } finally {
      setSaving(null);
    }
  };

  /** Puts what was read into the form. The person checks it; nothing is saved here. */
  const fillFrom = (document: ReadDocument): AppliedReading => {
    const before = { ...context?.data, invoiceNumber, issueDate, dueDate, currency, billing: billingAddress, shipping: shippingAddress, note, paymentTerms };
    const [customerBefore, emailBefore] = [customerName, customerEmail];
    const filled: string[] = [];
    const check: string[] = [];

    const customer = bestMatch(document.customer?.name, customers, customerLabel);
    if (customer) {
      chooseCustomer(customer.uuid);
      filled.push('customer');
    } else {
      check.push(
        document.customer
          ? `"${document.customer.name}" is not in your customers. Add this customer with the + button, or choose one from the list.`
          : 'The customer could not be read. Choose one from the list.',
      );
    }
    const changes: Record<string, unknown> = {};
    if (document.number) {
      changes.invoiceNumber = withDocumentAcronym(document.number, 'INV');
      filled.push('invoice number');
    }
    if (document.date) {
      changes.issueDate = document.date;
      changes.dueDate = document.dueDate ?? addDays(document.date, termsToDays(paymentTerms));
      filled.push('date');
    }
    if (document.dueDate) filled.push('due date');
    if (document.currency) {
      changes.currency = document.currency;
      filled.push('currency');
    }
    if (document.lines.length) {
      changes.table = document.lines.map((line, index) => ({
        id: index + 1,
        uuid: `custom-read-${index}`,
        productId: '',
        isCustom: true,
        lineKey: `read-${index}`,
        name: line.description || ['Invoice', document.number].filter(Boolean).join(' '),
        qty: line.quantity,
        price: line.unitPrice,
        tax: line.taxRate ?? DEFAULT_LINE_TAX_RATE,
      }));
      filled.push(document.lines.length === 1 ? '1 line' : `${document.lines.length} lines`);
    }
    setErrors({});
    context?.setData((prev: any) => ({ ...prev, ...changes }));
    check.push(...readingChecks(document, documentTotals((changes.table as TableItem[] | undefined) ?? []).total));
    return {
      filled,
      check,
      undo: () => {
        keepAddressOf.current = customerBefore;
        setCustomerName(customerBefore);
        setCustomerEmail(emailBefore);
        setBillingAddress(before.billing);
        setShippingAddress(before.shipping);
        context?.setData(before);
      },
    };
  };

  // Helper function to render required field marker
  const RequiredMark = () => <span className="ml-1 text-red-500">*</span>;

  const totals = documentTotals(context?.data?.table || []);
  const money = (n: number) =>
    `${currency} ${n.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;

  const resolvedEmail = customerEmail;

  const fillAddress = (address: string) => {
    setBillingAddress(address);
    setShippingAddress(address);
    context?.setData((prevData: any) => ({ ...prevData, billing: address, shipping: address }));
  };

  useCustomerAddressFill(customerName, (address, customer) => {
    if (customer.uuid === keepAddressOf.current) return;
    if (customer.email) setCustomerEmail(customer.email);
    if (address) fillAddress(address);
  });

  const chooseCustomer = (value: string) => {
    keepAddressOf.current = '';
    handleInputChange('customerName', value);
    const customer = customers.find((c) => c.uuid === value);
    // Nothing from the customer chosen before may stay on the invoice.
    setCustomerEmail(customer?.email || '');
    fillAddress(formatPartyAddress(customer?.address) || '');
  };

  return (
    <>
      <DocumentFormShell>
        {isEditMode ? null : (
          <DocumentReader
            what="an invoice you already have"
            onRead={fillFrom}
            onSource={(file) => {
              onSource?.(file);
              if (file && window.matchMedia('(min-width: 1024px)').matches) onOpenPreview?.();
            }}
          />
        )}
        {/* Party + balance due */}
        <DocumentFormCard flush>
          <div className="flex flex-wrap items-start justify-between gap-6">
            <div className="grid min-w-0 flex-1 grid-cols-1 gap-4 sm:grid-cols-2">
              <div className={errors.customerName ? 'error-field' : ''}>
                <div className="flex items-end gap-2">
                  <div className="min-w-0 flex-1">
                    <SearchableSelect
                      label="Customer"
                      options={customerOptions}
                      selectedValue={customerName}
                      onChange={chooseCustomer}
                      placeholder="Select a customer"
                      isDisabled={customersLoading}
                      required
                    />
                  </div>
                  <button
                    type="button"
                    onClick={() => setIsAddCustomerDrawer(true)}
                    className="inline-flex size-9 shrink-0 items-center justify-center rounded-[2px] bg-primary text-white hover:bg-brand-hover"
                    aria-label="Add customer"
                  >
                    <i className="ri-add-line text-xl" />
                  </button>
                </div>
                {errors.customerName ? (
                  <p className="mt-1 text-sm text-red-500">{errors.customerName}</p>
                ) : null}
              </div>
              <div className={errors.customerEmail ? 'error-field' : ''}>
                <Input
                  type="email"
                  label="Customer email"
                  name="customerEmail"
                  value={customerEmail}
                  onchange={(e: any) => {
                    setCustomerEmail(e.target.value);
                    setErrors((prev) => ({ ...prev, customerEmail: undefined }));
                  }}
                />
                {errors.customerEmail ? (
                  <p className="mt-1 text-sm text-red-500">{errors.customerEmail}</p>
                ) : null}
              </div>
            </div>
            <DocumentBalanceDue amount={money(totals.total)} />
          </div>
          {(sellerName || sellerAddressLines.length > 0) && (
            <div className="mt-4 border-t border-black/[0.06] pt-4 text-sm text-muted-foreground">
              <p className="text-[11px] font-semibold uppercase tracking-[0.08em] text-black/45">
                From (your organization)
              </p>
              <p className="mt-1 font-medium text-foreground">{sellerName}</p>
              {sellerAddressLines.map((line) => (
                <p key={line}>{line}</p>
              ))}
              {org?.businessPhone ? <p>{org.businessPhone}</p> : null}
              {org?.businessEmail ? <p>{org.businessEmail}</p> : null}
            </div>
          )}
        </DocumentFormCard>

        {/* Dates / terms / number — two rows so fields breathe */}
        <DocumentFormCard flush>
          <DocumentSectionTitle>Invoice details</DocumentSectionTitle>
          <div className="grid grid-cols-1 gap-x-6 gap-y-5 sm:grid-cols-2 lg:grid-cols-4">
            <div className={errors.paymentTerms ? 'error-field' : ''}>
              <Select
                label="Terms"
                options={[
                  { label: 'Due on receipt', value: 'Due on receipt' },
                  { label: 'Net 15', value: 'Net 15 days' },
                  { label: 'Net 30', value: 'Net 30 days' },
                  { label: 'Net 60', value: 'Net 60 days' },
                ]}
                selectedValue={paymentTerms}
                onChange={(value: any) => handleInputChange('paymentTerms', value)}
                bg="bg-white"
                error={errors.paymentTerms}
              />
            </div>
            <div className={errors.issueDate ? 'error-field' : ''}>
              <DatePicker
                label="Invoice date"
                name="issueDate"
                value={issueDate}
                onChange={(value) => handleInputChange('issueDate', value)}
                placeholder="Select date"
                error={errors.issueDate}
              />
            </div>
            <div className={errors.dueDate ? 'error-field' : ''}>
              <DatePicker
                label="Due date"
                name="dueDate"
                value={dueDate}
                min={issueDate || undefined}
                onChange={(value) => handleInputChange('dueDate', value)}
                placeholder="Select date"
                error={errors.dueDate}
              />
            </div>
            <div>
              <GeneratedNumberField
                label="Invoice no."
                name="invoiceNumber"
                acronym="INV"
                value={invoiceNumber}
                onChange={(value) => handleInputChange('invoiceNumber', value)}
              />
            </div>
            <div className={errors.currency ? 'error-field' : ''}>
              <Select
                label="Currency"
                options={[
                  { label: 'XAF', value: 'XAF' },
                  { label: 'USD ($)', value: 'USD' },
                  { label: 'EUR (€)', value: 'EUR' },
                ]}
                selectedValue={currency}
                onChange={(value: any) => handleInputChange('currency', value)}
                bg="bg-white"
                error={errors.currency}
              />
            </div>
          </div>
        </DocumentFormCard>

        {/* Addresses */}
        <DocumentFormCard flush>
          <DocumentSectionTitle>Addresses</DocumentSectionTitle>
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            <div className={errors.billingAddress ? 'error-field' : ''}>
              <TextArea
                label="Billing address"
                name="billing"
                value={billingAddress}
                onchange={(e: any) => handleInputChange('billing', e.target.value)}
                errors={errors.billingAddress}
              />
            </div>
            <div className={errors.shippingAddress ? 'error-field' : ''}>
              <TextArea
                label="Shipping address"
                name="shipping"
                value={shippingAddress}
                onchange={(e: any) => handleInputChange('shipping', e.target.value)}
                errors={errors.shippingAddress}
              />
            </div>
          </div>
        </DocumentFormCard>

        {/* Line items */}
        <DocumentFormCard flush>
          <DocumentSectionTitle>
            Product / service lines <RequiredMark />
          </DocumentSectionTitle>
          <DynamicTable showSummary={false} />
          {errors.lineItems && (
            <p className="mt-2 text-sm text-red-500">{errors.lineItems}</p>
          )}
        </DocumentFormCard>

        {/* Message + payments + totals */}
        <DocumentFormCard flush>
          <div className="grid grid-cols-1 gap-8 lg:grid-cols-12">
            <div className="space-y-6 lg:col-span-7">
              <div className={errors.notes ? 'error-field' : ''}>
                <TextArea
                  label="Message on invoice"
                  name="note"
                  value={note}
                  onchange={(e: any) => handleInputChange('note', e.target.value)}
                  errors={errors.notes}
                />
              </div>
              <div className="space-y-4 rounded-[2px] border border-black/[0.08] bg-main-bg/40 p-4">
                <PaymentMethodSelect
                  value={selectedPaymentMethod}
                  onChange={handlePaymentMethodChange}
                  error={errors.paymentMethod}
                  required={false}
                />
                <div className={errors.paymentReference ? 'error-field' : ''}>
                  <GeneratedNumberField
                    label="Payment reference"
                    name="paymentReference"
                    value={paymentReference}
                    onChange={(value) => handleInputChange('paymentReference', value)}
                    errors={errors.paymentReference}
                  />
                </div>
              </div>
            </div>
            <div className="lg:col-span-5">
              <div className="ml-auto w-full max-w-sm space-y-2 text-sm">
                <div className="flex justify-between text-black/70">
                  <span>Subtotal</span>
                  <span className="tabular-nums text-foreground">{money(totals.subtotal)}</span>
                </div>
                {totals.discount > 0 ? (
                  <div className="flex justify-between text-black/70">
                    <span>Discount</span>
                    <span className="tabular-nums text-foreground">-{money(totals.discount)}</span>
                  </div>
                ) : null}
                <div className="flex justify-between text-black/70">
                  <span>Tax</span>
                  <span className="tabular-nums text-foreground">{money(totals.tax)}</span>
                </div>
                <div className="flex justify-between border-t border-black/[0.08] pt-3 text-base font-medium">
                  <span>Total</span>
                  <span className="tabular-nums">{money(totals.total)}</span>
                </div>
                <div className="flex justify-between pt-1 text-base font-medium">
                  <span>Balance due</span>
                  <span className="tabular-nums text-primary">{money(totals.total)}</span>
                </div>
              </div>
            </div>
          </div>
        </DocumentFormCard>
      </DocumentFormShell>

      <DocumentFormFooter
        left={
          <ShadcnButton
            type="button"
            variant="outline"
            className="border-white/30 bg-transparent text-white hover:bg-white/10 hover:text-white"
            onClick={() => (isEditMode ? onSave?.() : router.push('/account_receivables/invoice'))}
          >
            Cancel
          </ShadcnButton>
        }
        center={
          <>
            <DocumentFooterLink
              onClick={() => {
                if (onOpenPreview) onOpenPreview();
                else if (onTogglePreview) onTogglePreview();
                else toast.info('Preview is available from the header.');
              }}
            >
              Print or Preview
            </DocumentFooterLink>
            <DocumentFooterLink href="/account_receivables/recurring">
              Make recurring
            </DocumentFooterLink>
          </>
        }
        right={
          <>
            <ShadcnButton
              type="button"
              variant="outline"
              className="border-white/40 bg-white text-foreground hover:bg-white/90"
              onClick={() => void handleSaveInvoice()}
              disabled={Boolean(saving)}
            >
              {saving === 'save' ? 'Saving…' : 'Save'}
            </ShadcnButton>
            <ShadcnButton
              type="button"
              className="bg-white/15 text-white hover:bg-white/25"
              onClick={() => void handleSaveInvoice(true)}
              disabled={Boolean(saving)}
            >
              {saving === 'send' ? 'Sending…' : 'Save and send'}
            </ShadcnButton>
          </>
        }
      />

      <SliderCustomer
        open={isAddCustomerDrawer}
        setOpen={setIsAddCustomerDrawer}
        showTrigger={false}
      />
    </>
  );
};

export default Left;
