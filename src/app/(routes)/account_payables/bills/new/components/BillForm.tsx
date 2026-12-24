'use client';
import { ReactNode, useEffect, useMemo, useState } from 'react';
import { useRouter } from 'next/navigation';
import {
  Controller,
  FormProvider,
  Resolver,
  useForm,
  useWatch,
} from 'react-hook-form';
import { yupResolver } from '@hookform/resolvers/yup';
import { toast } from 'sonner';
import Select from '@potta/components/select';
import SearchableSelect from '@potta/components/searchableSelect';
import TextArea from '@potta/components/textArea';
import { FormDatePicker } from '@potta/components/ui/date-picker';
import PaymentMethodSelect from '@potta/components/payment-method-select';
import SliderVendor from '@potta/app/(routes)/vendors/components/vendorSlider';
import { apiErrorMessage, formatDate, today, toDateInput } from '../../../../_shared/format';
import { usePurchaseOrderOptions, useVendorOptions } from '../../../hooks';
import { apLookupsApi } from '../../../utils/api';
import { formatMoney } from '@/lib/money';
import { GeneratedNumberField, withDocumentAcronym } from '@potta/components/generated-number-field';
import { useCreateBill } from '../../hooks';
import { BillCurrency, PaymentMethod } from '../../utils/types';
import { BillFormValues, billSchema, lineTotals } from '../validations/billValidation';
import LineItemsEditor, { DEFAULT_TAX_RATE } from './LineItemsEditor';
import BillDraftPreview from './BillDraftPreview';
import {
  DocumentBalanceDue,
  DocumentFields,
  DocumentTotals,
  DocumentFormCard,
  DocumentFormFooter,
  DocumentFormShell,
  DocumentSectionTitle,
} from '@potta/components/document-form-layout';
import { usePreviewDownload } from '@potta/components/document-editor-split';
import { Button as ShadcnButton } from '@/components/shadcn/button';
import { apiOptionalText } from '@/lib/document-api-fields';
import { accountLabel, expenseAccounts, loadChartAccounts } from '@/lib/chart-accounts';
import { DocumentReader, type AppliedReading } from '@/components/document-reading/DocumentReader';
import { readingChecks } from '@/components/document-reading/checks';
import { SourceOrPreview } from '@/components/document-reading/SourceOrPreview';
import { bestMatch } from '@/lib/document-reading/match';
import type { ReadDocument, ReadParty } from '@/lib/document-reading/types';

const CURRENCIES: { value: BillCurrency; label: string }[] = [
  { value: 'XAF', label: 'XAF (FCFA)' },
  { value: 'USD', label: 'USD ($)' },
  { value: 'EUR', label: 'EUR (€)' },
];

const RequiredMark = () => <span className="text-red-500">*</span>;

const addDays = (date: string, days: number) => {
  const d = new Date(`${date}T00:00:00`);
  d.setDate(d.getDate() + days);
  return toDateInput(d);
};

interface BillFormProps {
  /** Called after save (with the new bill id) or cancel; defaults to navigating back to the bills list. */
  onDone?: (billId?: string) => void;
  onOpenPreview?: () => void;
  /**
   * Side-by-side editor + live preview. Callers that show a bill preview must pass this
   * (full page and New bill sheet) so the modal dialog path cannot regress.
   */
  renderSplit: (
    form: ReactNode,
    preview: ReactNode,
    actions?: { onDownloadPdf?: () => void | Promise<void> },
  ) => ReactNode;
}

const BillForm = ({
  onDone,
  onOpenPreview,
  renderSplit,
}: BillFormProps) => {
  const router = useRouter();
  const createBill = useCreateBill();
  const { data: vendors = [], isLoading: vendorsLoading, refetch: refetchVendors } =
    useVendorOptions();
  const [copyingLines, setCopyingLines] = useState(false);
  const [addVendorOpen, setAddVendorOpen] = useState(false);
  const [newVendor, setNewVendor] = useState<ReadParty>();
  const [source, setSource] = useState<File | null>(null);
  const { registerDownload, onDownloadPdf } = usePreviewDownload();

  const methods = useForm<BillFormValues>({
    resolver: yupResolver(billSchema) as unknown as Resolver<BillFormValues>,
    defaultValues: {
      vendorId: '',
      purchaseOrderId: '',
      vendorInvoiceNumber: '',
      issueDate: today(),
      dueDate: addDays(today(), 30),
      currency: 'XAF',
      paymentMethod: 'BANK_TRANSFER',
      expenseAccountCode: '601',
      notes: '',
      lineItems: [],
    },
  });

  const {
    control,
    register,
    getValues,
    handleSubmit,
    reset,
    setValue,
    formState: { errors },
  } = methods;

  const vendorId = useWatch({ control, name: 'vendorId' });
  const purchaseOrderId = useWatch({ control, name: 'purchaseOrderId' });
  const currency = useWatch({ control, name: 'currency' });
  const issueDate = useWatch({ control, name: 'issueDate' });
  const lines = useWatch({ control, name: 'lineItems' }) ?? [];
  const expenseAccountCode = useWatch({ control, name: 'expenseAccountCode' });
  const [expenseOptions, setExpenseOptions] = useState([{ value: '601', label: '601 · Purchases' }]);
  useEffect(() => {
    void loadChartAccounts()
      .then((accounts) => {
        const options = expenseAccounts(accounts).map((a) => ({ value: a.code, label: accountLabel(a) }));
        if (options.length) setExpenseOptions(options);
      })
      .catch(() => undefined);
  }, []);
  const { data: purchaseOrders = [], isFetching: ordersLoading } = usePurchaseOrderOptions(
    vendorId || undefined,
  );

  const summary = useMemo(
    () =>
      lines.reduce(
        (acc, line) => {
          const t = lineTotals(line ?? {});
          acc.subtotal += t.gross;
          acc.discount += t.discount;
          acc.tax += t.tax;
          acc.total += t.total;
          return acc;
        },
        { subtotal: 0, discount: 0, tax: 0, total: 0 },
      ),
    [lines],
  );

  const copyLinesFromOrder = async () => {
    if (!purchaseOrderId) return;
    setCopyingLines(true);
    try {
      const orderLines = await apLookupsApi.purchaseOrderLines(purchaseOrderId);
      if (orderLines.length === 0) {
        toast.info('This purchase order has no line items');
        return;
      }
      setValue(
        'lineItems',
        orderLines.map((l) => ({
          description: l.description || 'Item',
          quantity: Number(l.quantity ?? 1),
          unitPrice: Number(l.unitPrice ?? 0),
          taxRate: l.taxRate != null ? Number(l.taxRate) : DEFAULT_TAX_RATE,
          discountAmount: Number(l.discountAmount ?? 0),
          productId: l.product?.uuid,
        })),
        { shouldValidate: true },
      );
      toast.success(`Copied ${orderLines.length} line(s) from the purchase order`);
    } catch (error) {
      toast.error(apiErrorMessage(error, 'Could not load the purchase order lines'));
    } finally {
      setCopyingLines(false);
    }
  };

  /** Puts what was read into the form. The person checks it; nothing is saved here. */
  const fillFrom = (document: ReadDocument): AppliedReading => {
    const before = structuredClone(getValues());
    const filled: string[] = [];
    const check: ReactNode[] = [];
    const set = <K extends keyof BillFormValues>(name: K, value: BillFormValues[K], label: string) => {
      setValue(name, value as never, { shouldValidate: true, shouldDirty: true });
      filled.push(label);
    };

    const vendor = bestMatch(document.supplier?.name, vendors, (v) => v.name);
    if (vendor) {
      set('vendorId', vendor.uuid, 'supplier');
      setValue('purchaseOrderId', '');
    } else if (document.supplier) {
      const supplier = document.supplier;
      check.push(
        <>
          &ldquo;{supplier.name}&rdquo; is not in your suppliers.{' '}
          <button
            type="button"
            className="font-medium text-primary underline"
            onClick={() => {
              setNewVendor(supplier);
              setAddVendorOpen(true);
            }}
          >
            Add this supplier
          </button>
          , or choose one from the list.
        </>,
      );
    } else check.push('The supplier could not be read. Choose one from the list.');

    if (document.number) set('vendorInvoiceNumber', document.number, 'invoice number');
    if (document.date) set('issueDate', document.date, 'date');
    if (document.dueDate) set('dueDate', document.dueDate, 'due date');
    else if (document.date) setValue('dueDate', addDays(document.date, 30), { shouldValidate: true });
    if (!document.date) check.push('The date could not be read. Today is filled in.');
    if (document.currency) set('currency', document.currency, 'currency');
    if (document.lines.length) {
      set(
        'lineItems',
        document.lines.map((line) => ({
          description: line.description || ['Invoice', document.number, document.supplier?.name].filter(Boolean).join(' '),
          quantity: line.quantity,
          unitPrice: line.unitPrice,
          taxRate: line.taxRate ?? DEFAULT_TAX_RATE,
          discountAmount: 0,
        })),
        document.lines.length === 1 ? '1 line' : `${document.lines.length} lines`,
      );
    }
    check.push(...readingChecks(document, getValues('lineItems').reduce((sum, line) => sum + lineTotals(line).total, 0)));
    return { filled, check, undo: () => reset(before) };
  };

  const onSubmit = (values: BillFormValues) => {
    createBill.mutate(
      {
        vendorId: values.vendorId,
        purchaseOrderId: values.purchaseOrderId || undefined,
        vendorInvoiceNumber: values.vendorInvoiceNumber?.trim()
          ? withDocumentAcronym(values.vendorInvoiceNumber, 'BILL')
          : undefined,
        issueDate: values.issueDate,
        dueDate: values.dueDate,
        currency: values.currency,
        paymentMethod: values.paymentMethod,
        expenseAccountCode: values.expenseAccountCode.trim(),
        notes: apiOptionalText(values.notes),
        lineItems: values.lineItems.map((l) => ({
          description: l.description.trim(),
          quantity: Number(l.quantity),
          unitPrice: Number(l.unitPrice),
          taxRate: l.taxRate != null ? Number(l.taxRate) : undefined,
          discountAmount: l.discountAmount ? Number(l.discountAmount) : undefined,
          productId: l.productId || undefined,
        })),
      },
      {
        onSuccess: (bill) =>
          onDone ? onDone(bill.uuid) : router.push(`/account_payables/bills?id=${bill.uuid}`),
      },
    );
  };

  const fields = (
    <>
      <DocumentReader
        what="the supplier's invoice"
        onRead={fillFrom}
        onSource={(file) => {
          setSource(file);
          // Side by side on a computer. On a phone the form stays in view, with the document one tap away.
          if (file && window.matchMedia('(min-width: 1024px)').matches) onOpenPreview?.();
        }}
      />
      <DocumentFormCard flush>
        <div className="flex flex-col gap-4 form-lg:flex-row form-lg:items-start form-lg:gap-8">
          <DocumentFields className="order-last min-w-0 flex-1 form-lg:order-none">
            <Controller
              control={control}
              name="vendorId"
              render={({ field }) => (
                <div className="flex items-end gap-2">
                  <div className="min-w-0 flex-1">
                    <SearchableSelect
                      label="Vendor"
                      required
                      options={vendors.map((v) => ({ label: v.name, value: v.uuid }))}
                      selectedValue={field.value}
                      onChange={(value: string) => {
                        field.onChange(value);
                        setValue('purchaseOrderId', '');
                        const vendor = vendors.find((v) => v.uuid === value);
                        const vendorCurrency = CURRENCIES.find((c) => c.value === vendor?.currency)
                          ?.value;
                        if (vendorCurrency) setValue('currency', vendorCurrency);
                      }}
                      placeholder={vendorsLoading ? 'Loading vendors…' : 'Select a vendor'}
                      isDisabled={vendorsLoading}
                      error={errors.vendorId?.message}
                    />
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      setNewVendor(undefined);
                      setAddVendorOpen(true);
                    }}
                    className="mb-0.5 inline-flex size-9 shrink-0 items-center justify-center rounded-[2px] bg-primary text-white hover:bg-brand-hover"
                    aria-label="Add vendor"
                    title="Add vendor"
                  >
                    <i className="ri-add-line text-xl" />
                  </button>
                </div>
              )}
            />
            <Controller
              control={control}
              name="purchaseOrderId"
              render={({ field }) => (
                <div>
                  <SearchableSelect
                    label="Purchase order"
                    options={purchaseOrders.map((po) => ({
                      value: po.uuid,
                      label: `${po.orderNumber || po.purchaseOrderId || po.uuid.slice(0, 8)} · ${formatDate(
                        po.orderDate,
                      )} · ${formatMoney(po.orderTotal, currency)}`,
                    }))}
                    selectedValue={field.value}
                    onChange={(value: string) => field.onChange(value)}
                    placeholder={
                      !vendorId
                        ? 'Select a vendor first'
                        : ordersLoading
                          ? 'Loading orders…'
                          : purchaseOrders.length === 0
                            ? 'No purchase orders'
                            : 'Link a purchase order…'
                    }
                    isDisabled={!vendorId || purchaseOrders.length === 0}
                  />
                  {purchaseOrderId && (
                    <button
                      type="button"
                      disabled={copyingLines}
                      onClick={copyLinesFromOrder}
                      className="mt-1 text-sm font-medium text-primary hover:underline disabled:opacity-50"
                    >
                      {copyingLines ? 'Copying lines…' : 'Copy lines from order'}
                    </button>
                  )}
                </div>
              )}
            />
          </DocumentFields>
          <DocumentBalanceDue amount={formatMoney(summary.total, currency)} />
        </div>
      </DocumentFormCard>

      <DocumentFormCard flush>
        <DocumentSectionTitle>Bill details</DocumentSectionTitle>
        <DocumentFields columns={3}>
          <Controller
            control={control}
            name="vendorInvoiceNumber"
            render={({ field }) => (
              <GeneratedNumberField
                label="Bill no."
                name="vendorInvoiceNumber"
                acronym="BILL"
                value={field.value ?? ''}
                onChange={(value) => setValue('vendorInvoiceNumber', value, { shouldDirty: true, shouldValidate: true })}
                errors={errors.vendorInvoiceNumber?.message}
              />
            )}
          />
          <FormDatePicker control={control} name="issueDate" label="Bill date" />
          <FormDatePicker control={control} name="dueDate" label="Due date" min={issueDate} />
          <Controller
            control={control}
            name="currency"
            render={({ field }) => (
              <Select
                label="Currency"
                options={CURRENCIES}
                selectedValue={field.value}
                onChange={(v: string) => field.onChange(v as BillCurrency)}
                bg="bg-white"
              />
            )}
          />
          <Controller
            control={control}
            name="expenseAccountCode"
            render={({ field }) => (
              <Select
                label="Expense account"
                required
                options={expenseOptions}
                selectedValue={field.value}
                onChange={field.onChange}
                bg="bg-white"
              />
            )}
          />
          <div className="min-w-0">
            <Controller
              control={control}
              name="paymentMethod"
              render={({ field }) => (
                <PaymentMethodSelect
                  value={field.value}
                  onChange={(code) => field.onChange(code as PaymentMethod)}
                  error={errors.paymentMethod?.message}
                  required={false}
                />
              )}
            />
          </div>
        </DocumentFields>
      </DocumentFormCard>

      <DocumentFormCard flush>
        <DocumentSectionTitle>
          Product / service lines <RequiredMark />
        </DocumentSectionTitle>
        <LineItemsEditor control={control} errors={errors} currency={currency} />
      </DocumentFormCard>

      <DocumentFormCard flush>
        <DocumentFields className="gap-x-8">
          <div>
            <TextArea
              name="notes"
              label="Message on bill"
              placeholder="Notes visible on this bill"
              register={register}
              errors={errors.notes}
            />
            <p className="mt-2 text-xs text-muted-foreground">
              Saved as a draft. Approving it books {expenseAccountCode || '601'} and VAT against the supplier.
            </p>
          </div>
          <DocumentTotals {...summary} currency={currency} totalLabel="Balance due" />
        </DocumentFields>
      </DocumentFormCard>
    </>
  );

  const formColumn = (
    <form onSubmit={handleSubmit(onSubmit)}>
      <DocumentFormShell>{fields}</DocumentFormShell>
      <DocumentFormFooter
        left={
          <ShadcnButton
            type="button"
            variant="outline"
            className="border-white/30 bg-transparent text-white hover:bg-white/10 hover:text-white"
            onClick={() => (onDone ? onDone() : router.push('/account_payables/bills'))}
          >
            Cancel
          </ShadcnButton>
        }
        right={
          <ShadcnButton type="submit" className="bg-white text-foreground hover:bg-white/90" disabled={createBill.isPending}>
            {createBill.isPending ? 'Saving…' : 'Save bill'}
          </ShadcnButton>
        }
      />
    </form>
  );

  const vendorCreateSheet = (
    <SliderVendor
      open={addVendorOpen}
      setOpen={setAddVendorOpen}
      showTrigger={false}
      prefill={newVendor}
      onCreated={(id) => {
        void refetchVendors().then(() => {
          if (id) setValue('vendorId', id, { shouldValidate: true });
        });
      }}
    />
  );

  return (
    <FormProvider {...methods}>
      {renderSplit(
        formColumn,
        <SourceOrPreview
          file={source}
          preview={<BillDraftPreview vendors={vendors} onRegisterDownload={registerDownload} />}
        />,
        { onDownloadPdf },
      )}
      {vendorCreateSheet}
    </FormProvider>
  );
};

export default BillForm;
