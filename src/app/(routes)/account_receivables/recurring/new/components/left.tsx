'use client'; // For Next.js 13+ App Directory
import Input from '@potta/components/input';
import SearchSelect from '@potta/components/search-select';
import { useContext, useState, useEffect } from 'react';
import DynamicTable from './newtableInvoice';
import { ContextData } from '@potta/components/providers/DataProvider';
import useGetAllCustomers from '@potta/app/(routes)/customers/hooks/useGetAllCustomers';
import SliderCustomer from '@potta/app/(routes)/customers/components/customerSlider';
import Select from '@potta/components/select';
import { Customer } from '@potta/app/(routes)/customers/utils/types';
import { set } from 'react-hook-form';
import TextArea from '@potta/components/textArea';
import { DatePicker } from '@potta/components/ui/date-picker';

import { toast } from 'sonner';
import useCreateInvoice from '../../_hooks/useCreateInvoice';
import { GeneratedNumberField } from '@potta/components/generated-number-field';
import PaymentMethodSelect from '@potta/components/payment-method-select';
import { withOptionalDocumentFields } from '@/lib/document-api-fields';
import { useCustomerAddressFill } from '@/hooks/use-customer-address';
import {
  DocumentFields,
  DocumentFormCard,
  DocumentFormFooter,
  DocumentFormShell,
  DocumentMoreFields,
  DocumentSectionTitle,
} from '@potta/components/document-form-layout';
import { Button as ShadcnButton } from '@/components/shadcn/button';
import { useRouter } from 'next/navigation';

// Define Option interface to match the one in SearchSelect component
interface Option {
  label: string;
  value: string | number;
}

// Add these interfaces at the top of your file with the other interfaces
interface TableItem {
  name: string;
  qty: number;
  price: number;
  tax: number;
  productId: string;
  uuid: string;
  id: number;
}

interface LineItemsDto {
  description: string;
  quantity: number;
  discountCap: number;
  discountType: string;
  unitPrice: number;
  taxRate: number;
  discountRate: number;
  productId: string;
}

// Add validation errors interface
interface ValidationErrors {
  issueDate?: string;
  dueDate?: string;
  customerName?: string;
  billingAddress?: string;
  lineItems?: string;
  paymentMethod?: string;
  frequency?: string;
  startDate?: string;
  endDate?: string;
  occurrences?: string;
}

// Define recurring frequency options
const frequencyOptions = [
  { label: 'Weekly', value: 'Weekly' },
  { label: 'Bi-Weekly', value: 'BiWeekly' },
  { label: 'Monthly', value: 'Monthly' },
  { label: 'Quarterly', value: 'Quarterly' },
  { label: 'Semi-Annually', value: 'SemiAnnually' },
  { label: 'Annually', value: 'Annually' },
];

const Left = () => {
  const context = useContext(ContextData);
  const router = useRouter();
  const [selectedPaymentMethod, setSelectedPaymentMethod] =
    useState<string>('');
  const { data, isLoading: customersLoading } = useGetAllCustomers({
    page: 1,
    limit: 100,
  });
  const customers: Customer[] = data?.data || [];
  const [issueDate, setIssueDate] = useState('');
  const [dueDate, setDueDate] = useState('');
  const [invoice, setInvoice] = useState('Invoice');
  const [customerName, setCustomerName] = useState('');
  const [selectedCustomer, setSelectedCustomer] = useState<Option | null>(null);
  const [invoiceNumber, setInvoiceNumber] = useState('0025');
  const [currency, setCurrency] = useState('XAF');
  const [invoiceType, setInvioceType] = useState('Invoice');
  const [billingAddress, setBillingAddress] = useState('');
  const [shippingAddress, setShippingAddress] = useState('');
  const [note, setNote] = useState('');
  const [paymentTerms, setPaymentTerms] = useState('');
  const [paymentReference, setPaymentReference] = useState('');
  const [isAddCustomerDrawer, setIsAddCustomerDrawer] = useState(false);
  const [taxRate, setTaxRate] = useState(0);
  const [errors, setErrors] = useState<ValidationErrors>({});
  const [formSubmitted, setFormSubmitted] = useState(false);

  // Recurring invoice specific states
  const [frequency, setFrequency] = useState('Monthly');
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [occurrences, setOccurrences] = useState('');
  const [isEndDateOption, setIsEndDateOption] = useState(true);

  useCustomerAddressFill(customerName, (address) => {
    if (!address) return;
    setBillingAddress(address);
    setShippingAddress(address);
    context?.setData((prevData: any) => ({
      ...prevData,
      billing: address,
      shipping: address,
    }));
  });

  // Create customer options with proper typing
  const customerOptions: Option[] = customers.map((customer: Customer) => ({
    label:
      customer.firstName ||
      customer.lastName ||
      `Customer ${customer.customerId || customer.uuid.slice(0, 8)}`,
    value: customer.uuid,
  }));

  // Set start date to today by default
  useEffect(() => {
    if (!startDate) {
      const today = new Date().toISOString().split('T')[0];
      setStartDate(today);
      context?.setData((prevData: any) => ({
        ...prevData,
        startDate: today,
      }));
    }
  }, [context, startDate]);

  const handleInputChange = (key: string, value: any) => {
    // Clear error for this field if it exists
    if (errors[key as keyof ValidationErrors]) {
      setErrors((prev) => ({ ...prev, [key]: undefined }));
    }

    // Update local state
    switch (key) {
      case 'issueDate':
        setIssueDate(value);
        break;
      case 'dueDate':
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
        setPaymentTerms(value);
        break;
      case 'taxRate':
        setTaxRate(value);
        break;
      case 'frequency':
        setFrequency(value);
        break;
      case 'startDate':
        setStartDate(value);
        break;
      case 'endDate':
        setEndDate(value);
        break;
      case 'occurrences':
        setOccurrences(value);
        break;
      default:
        break;
    }
    // Update context data
    context?.setData((prevData: any) => ({
      ...prevData,
      [key]: value,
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

  const validateForm = () => {
    const newErrors: ValidationErrors = {};

    // Required field validation
    if (!issueDate) newErrors.issueDate = 'Issue date is required';
    if (!dueDate) newErrors.dueDate = 'Due date is required';
    if (!customerName) newErrors.customerName = 'Customer is required';
    if (!selectedPaymentMethod)
      newErrors.paymentMethod = 'Payment method is required';
    if (!frequency) newErrors.frequency = 'Frequency is required';
    if (!startDate) newErrors.startDate = 'Start date is required';

    // Validate end date or occurrences based on selection
    if (isEndDateOption) {
      if (!endDate) newErrors.endDate = 'End date is required';
      if (endDate && new Date(endDate) <= new Date(startDate)) {
        newErrors.endDate = 'End date must be after start date';
      }
    } else {
      if (!occurrences || parseInt(occurrences) <= 0) {
        newErrors.occurrences = 'Number of occurrences must be greater than 0';
      }
    }

    // Check if there are line items
    const tableData = context?.data?.table || [];
    if (tableData.length === 0)
      newErrors.lineItems = 'At least one item is required';

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const mutation = useCreateInvoice();
  const handleSaveInvoice = () => {
    setFormSubmitted(true);

    // Validate form
    const isValid = validateForm();
    if (!isValid) {
      // Scroll to the first error
      const firstErrorField = document.querySelector('.error-field');
      if (firstErrorField) {
        firstErrorField.scrollIntoView({ behavior: 'smooth', block: 'center' });
      }
      return;
    }

    // Get table data from context with type annotation
    const tableData: TableItem[] = context?.data?.table || [];

    // Format line items according to LineItemsDto structure with proper typing
    const lineItems: LineItemsDto[] = tableData.map((item: TableItem) => ({
      description: item.name,
      quantity: item.qty,
      discountCap: 0,
      discountType: 'PercentageWithCap',
      unitPrice: Number(item.price),
      taxRate: item.tax,
      discountRate: 0,
      productId: item.uuid,
    }));

    // Calculate total amount with proper typing
    const totalAmount = tableData.reduce((sum: number, item: TableItem) => {
      const itemTotal = item.qty * item.price;
      const itemTax = (itemTotal * item.tax) / 100;
      return sum + itemTotal + itemTax;
    }, 0);

    const InvoiceData = withOptionalDocumentFields(
      {
        issuedDate: issueDate,
        dueDate: dueDate,
        invoiceType: invoiceType,
        currency: currency,
        taxRate: Number(taxRate),
        totalAmount: totalAmount,
        paymentReference: paymentReference || undefined,
        paymentMethod: selectedPaymentMethod || undefined,
        invoiceNumber: invoiceNumber,
        discountAmount: 0,
        customerId: customerName,
        salePersonId: 'c9c0c3a4-353f-4907-a342-ae64e629936f',
        lineItems: lineItems,
        isRecurring: true,
        frequency: frequency,
        startDate: startDate,
        endDate: isEndDateOption ? endDate : null,
        occurrences: !isEndDateOption ? parseInt(occurrences) : null,
      },
      {
        shippingAddress,
        billingAddress,
        paymentTerms,
        notes: note,
      },
    );

    // Save to context
    context?.setData((prevData: any) => ({
      ...prevData,
      saleReceipt: InvoiceData,
    }));

    console.log('Raw Recurring Invoice Data:', InvoiceData);
    mutation.mutate(InvoiceData, {
      onSuccess: () => {
        toast.success(
          `Recurring ${InvoiceData.invoiceType} created successfully`
        );
        // You can add navigation or other actions here after successful creation
      },
      onError: (error: any) => {
        toast.error(
          `Failed to create Recurring Invoice: ${
            error.message || 'Unknown error'
          }`
        );
        console.error(
          'Error creating Recurring Invoice Please Try again later:',
          error
        );
      },
    });
  };

  // Helper function to render required field marker
  const RequiredMark = () => <span className="text-red-500 ml-1">*</span>;

  return (
    <>
      <DocumentFormShell>
        <DocumentFormCard flush>
          <DocumentFields>
            <div className={errors.customerName ? 'error-field' : ''}>
              <div className="flex items-end gap-2">
                <div className="min-w-0 flex-1">
                  <SearchSelect
                    label={<>Customer<RequiredMark /></>}
                    options={customerOptions}
                    value={selectedCustomer}
                    onChange={(option: Option | null) => {
                      setSelectedCustomer(option);
                      handleInputChange('customerName', option?.value || '');
                    }}
                    isLoading={customersLoading}
                    placeholder="Select a customer"
                    isClearable
                    isSearchable
                  />
                </div>
                <button
                  type="button"
                  onClick={() => setIsAddCustomerDrawer(true)}
                  className="inline-flex size-10 shrink-0 items-center justify-center rounded-[2px] bg-primary text-white hover:bg-brand-hover"
                  aria-label="Add customer"
                >
                  <i className="ri-add-line text-xl" />
                </button>
              </div>
              {errors.customerName ? <p className="mt-1 text-sm text-red-500">{errors.customerName}</p> : null}
            </div>
            <Select
              label="Currency"
              options={[
                { label: 'XAF', value: 'XAF' },
                { label: 'USD ($)', value: 'USD' },
                { label: 'EUR (€)', value: 'EUR' },
              ]}
              selectedValue={currency}
              onChange={(value: any) => handleInputChange('currency', value)}
              bg=""
            />
          </DocumentFields>
        </DocumentFormCard>

        <DocumentFormCard flush>
          <DocumentSectionTitle>How often</DocumentSectionTitle>
          <DocumentFields columns={3}>
            <Select
              label={<>Repeat<RequiredMark /></>}
              options={frequencyOptions}
              selectedValue={frequency}
              onChange={(value: any) => handleInputChange('frequency', value)}
              bg=""
              error={errors.frequency}
            />
            <div className={errors.startDate ? 'error-field' : ''}>
              <DatePicker
                label="Start date"
                required
                name="startDate"
                value={startDate}
                onChange={(value) => handleInputChange('startDate', value)}
                placeholder="Select start date"
                error={errors.startDate}
              />
            </div>
            <Select
              label="Ends"
              options={[
                { label: 'On a date', value: 'date' },
                { label: 'After a number of times', value: 'count' },
              ]}
              selectedValue={isEndDateOption ? 'date' : 'count'}
              onChange={(value: any) => setIsEndDateOption(value === 'date')}
              bg=""
            />
            {isEndDateOption ? (
              <div className={errors.endDate ? 'error-field' : ''}>
                <DatePicker
                  label="End date"
                  required
                  name="endDate"
                  value={endDate}
                  min={startDate || undefined}
                  onChange={(value) => handleInputChange('endDate', value)}
                  placeholder="Select end date"
                  error={errors.endDate}
                />
              </div>
            ) : (
              <Input
                type="number"
                label="How many times"
                required
                name="occurrences"
                value={occurrences}
                min={1}
                onchange={(e: any) => handleInputChange('occurrences', e.target.value)}
                placeholder="For example 12"
                errors={errors.occurrences ? { message: errors.occurrences } : undefined}
              />
            )}
            <div className={errors.issueDate ? 'error-field' : ''}>
              <DatePicker
                label="First invoice date"
                required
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
                required
                name="dueDate"
                value={dueDate}
                min={issueDate || undefined}
                onChange={(value) => handleInputChange('dueDate', value)}
                placeholder="Select date"
                error={errors.dueDate}
              />
            </div>
          </DocumentFields>
        </DocumentFormCard>

        <DocumentFormCard flush>
          <DocumentSectionTitle>
            Items <RequiredMark />
          </DocumentSectionTitle>
          <DynamicTable />
          {errors.lineItems ? <p className="mt-2 text-sm text-red-500">{errors.lineItems}</p> : null}
        </DocumentFormCard>

        <DocumentFormCard flush>
          <DocumentFields>
            <div className={errors.paymentMethod ? 'error-field' : ''}>
              <PaymentMethodSelect value={selectedPaymentMethod} onChange={handlePaymentMethodChange} error={errors.paymentMethod} />
            </div>
            <GeneratedNumberField
              label="Payment reference"
              name="paymentReference"
              value={paymentReference}
              onChange={(value) => handleInputChange('paymentReference', value)}
            />
            <TextArea
              label="Payment terms"
              name="paymentTerms"
              value={paymentTerms}
              onchange={(e: any) => handleInputChange('paymentTerms', e.target.value)}
            />
            <TextArea label="Message on invoice" name="note" value={note} onchange={(e: any) => handleInputChange('note', e.target.value)} />
          </DocumentFields>
        </DocumentFormCard>

        <DocumentMoreFields title="Addresses" hint={billingAddress.split('\n')[0] || 'Billing and shipping address'}>
          <DocumentFields>
            <TextArea label="Billing address" name="billing" value={billingAddress} onchange={(e: any) => handleInputChange('billing', e.target.value)} />
            <TextArea label="Shipping address" name="shipping" value={shippingAddress} onchange={(e: any) => handleInputChange('shipping', e.target.value)} />
          </DocumentFields>
        </DocumentMoreFields>
      </DocumentFormShell>
      <DocumentFormFooter
        left={
          <ShadcnButton
            type="button"
            variant="outline"
            className="border-white/30 bg-transparent text-white hover:bg-white/10 hover:text-white"
            onClick={() => router.push('/account_receivables/recurring')}
          >
            Cancel
          </ShadcnButton>
        }
        right={
          <ShadcnButton
            type="button"
            className="bg-white text-foreground hover:bg-white/90"
            onClick={handleSaveInvoice}
            disabled={mutation.isPending}
          >
            {mutation.isPending ? 'Saving…' : 'Save'}
          </ShadcnButton>
        }
      />
      <SliderCustomer open={isAddCustomerDrawer} setOpen={setIsAddCustomerDrawer} showTrigger={false} />
    </>
  );
};

export default Left;
