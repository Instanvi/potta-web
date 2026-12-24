'use client';
import { useEffect } from 'react';
import { Controller, useForm } from 'react-hook-form';
import { yupResolver } from '@hookform/resolvers/yup';
import * as yup from 'yup';
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
} from '@potta/components/ui/sheet';
import Button from '@potta/components/button';
import { GenerateNumberButton } from '@potta/components/generated-number-field';
import Input from '@potta/components/input';
import { FormDatePicker } from '@potta/components/ui/date-picker';
import SearchSelect, { type Option } from '@potta/components/search-select';
import Select from '@potta/components/select';
import { formatMoney } from '@/lib/money';
import { today } from '../../../_shared/format';
import {
  useCashAccounts,
  useLastRates,
  useCreateCashbookEntry,
  useUpdateCashbookEntry,
} from '../hooks';
import { accountLabel, expenseAccounts, incomeAccounts, useChartAccounts, type ChartAccount } from '@/lib/chart-accounts';
import {
  CashbookCategory,
  CashbookCurrency,
  CashbookDirection,
  CashbookEntry,
  CashbookEntryType,
  categoriesFor,
} from '../utils/types';

const schema = yup.object({
  direction: yup.mixed<CashbookDirection>().oneOf(['IN', 'OUT']).required(),
  entryType: yup
    .mixed<CashbookEntryType>()
    .oneOf(['RECEIPT', 'PAYMENT', 'TRANSFER'])
    .required(),
  /** What one unit of the currency is worth in FCFA. */
  exchangeRate: yup
    .number()
    .transform((value, original) => (original === '' || original == null ? undefined : value))
    .typeError('Enter the rate')
    .when('currency', {
      is: (currency: string) => currency !== 'XAF',
      then: (rate) => rate.required('Enter the rate').moreThan(0, 'The rate must be more than 0'),
    }),
  category: yup.string().default(''),
  amount: yup
    .number()
    .typeError('Enter an amount')
    .moreThan(0, 'Amount must be greater than 0')
    .required('Amount is required'),
  currency: yup.mixed<CashbookCurrency>().oneOf(['XAF', 'USD', 'EUR']).required(),
  transactionDate: yup.string().required('Date is required'),
  cashAccountId: yup.string().default(''),
  reference: yup.string().default(''),
  counterparty: yup.string().default(''),
  narration: yup.string().default(''),
  categoryAccountId: yup.string().default(''),
});

type FormValues = yup.InferType<typeof schema>;

const defaults = (entry?: CashbookEntry | null, day?: string): FormValues => ({
  direction: entry?.direction ?? 'OUT',
  entryType: entry?.entryType ?? 'PAYMENT',
  category: entry?.category ?? '',
  amount: entry ? Number(entry.amount) : (undefined as unknown as number),
  currency: entry?.currency ?? 'XAF',
  exchangeRate: entry?.exchangeRate && entry.currency !== 'XAF' ? Number(entry.exchangeRate) : undefined,
  transactionDate: entry?.transactionDate
    ? String(entry.transactionDate).slice(0, 10)
    : (day ?? today()),
  cashAccountId: entry?.cashAccountId ?? '',
  reference: entry?.reference ?? '',
  counterparty: entry?.counterparty ?? '',
  narration: entry?.narration ?? '',
  categoryAccountId: '',
});

interface Props {
  open: boolean;
  /** The day a new entry starts with, chosen in the calendar. */
  day?: string;
  entry: CashbookEntry | null;
  onClose: () => void;
}

const CashbookEntrySheet = ({ open, entry, day, onClose }: Props) => {
  const isEdit = !!entry;
  const { data: cashAccounts = [], isLoading: accountsLoading } = useCashAccounts();
  const { data: chart = [] } = useChartAccounts();
  const createMutation = useCreateCashbookEntry();
  const updateMutation = useUpdateCashbookEntry();
  const pending = createMutation.isPending || updateMutation.isPending;

  const {
    register,
    control,
    handleSubmit,
    reset,
    watch,
    setValue,
    setError,
    getValues,
    formState: { errors },
  } = useForm<FormValues>({
    resolver: yupResolver(schema),
    defaultValues: defaults(entry, day),
  });

  useEffect(() => {
    if (open) reset(defaults(entry, day));
  }, [open, entry, day, reset]);

  const direction = watch('direction');
  const [amount, currency, rate] = watch(['amount', 'currency', 'exchangeRate']);
  const foreign = currency !== 'XAF';
  const { data: lastRates } = useLastRates(open && foreign);
  const inFcfa = foreign && Number(amount) > 0 && Number(rate) > 0 ? Number(amount) * Number(rate) : null;
  useEffect(() => {
    const last = lastRates?.[currency];
    if (last && foreign && !getValues('exchangeRate')) setValue('exchangeRate', last);
  }, [lastRates, currency, foreign, getValues, setValue]);
  const keepsCategory = isEdit && direction === entry?.direction;
  const toOption = (a: ChartAccount): Option => ({ value: a.uuid, label: accountLabel(a) });
  const postingAccounts = (direction === 'OUT' ? expenseAccounts(chart) : incomeAccounts(chart)).map(toOption);
  const cashOptions = cashAccounts.map(toOption);
  const categoryOptions = categoriesFor(direction).map((c) => ({
    value: c.value as string,
    label: c.label,
  }));

  // An edit keeps the account it was posted to, unless money in becomes money out or the other way round.
  const hasCategory = () => {
    if (keepsCategory || getValues('category')) return true;
    setError('category', { message: 'Category is required' });
    return false;
  };

  const onSubmit = (values: FormValues) => {
    if (!hasCategory()) return;
    const payload = {
      ...values,
      exchangeRate: foreign ? values.exchangeRate : undefined,
      category: (values.category || undefined) as CashbookCategory,
      cashAccountId: values.cashAccountId || undefined,
      categoryAccountId: values.categoryAccountId || undefined,
    };
    if (isEdit) {
      updateMutation.mutate({ id: entry!.uuid, data: payload }, { onSuccess: onClose });
    } else {
      createMutation.mutate(payload, { onSuccess: onClose });
    }
  };

  return (
    <Sheet open={open} onOpenChange={(value) => !value && onClose()}>
      <SheetContent side="right" className="w-full overflow-y-auto rounded-none sm:max-w-lg">
        <SheetHeader>
          <SheetTitle>{isEdit ? 'Edit cashbook entry' : 'New cashbook entry'}</SheetTitle>
        </SheetHeader>
        <form onSubmit={handleSubmit(onSubmit, () => void hasCategory())} className="mt-6 space-y-4">
          <div className="flex gap-1 rounded-[2px] bg-brand-subtle p-1">
            {(['IN', 'OUT'] as CashbookDirection[]).map((d) => (
              <button
                key={d}
                type="button"
                onClick={() => {
                  setValue('direction', d);
                  setValue('entryType', d === 'IN' ? 'RECEIPT' : 'PAYMENT');
                  setValue('category', '');
                  setValue('categoryAccountId', '');
                }}
                className={`h-9 flex-1 rounded-[2px] text-sm font-medium transition-colors ${
                  direction === d
                    ? 'bg-background text-primary shadow-sm'
                    : 'text-muted-foreground hover:text-primary'
                }`}
              >
                {d === 'IN' ? 'Money in' : 'Money out'}
              </button>
            ))}
          </div>

          <Controller
            name="category"
            control={control}
            render={({ field }) => (
              <Select
                label={keepsCategory ? 'Category (leave empty to keep)' : 'Category'}
                required={!keepsCategory}
                options={categoryOptions}
                selectedValue={field.value ?? ''}
                onChange={field.onChange}
                bg="bg-white"
                name="Select category"
                error={errors.category?.message}
              />
            )}
          />

          <Controller
            name="categoryAccountId"
            control={control}
            render={({ field }) => (
              <SearchSelect
                label="Post to account (optional)"
                options={postingAccounts}
                placeholder="Use the category's account"
                value={postingAccounts.find((o) => o.value === field.value)}
                onChange={(o) => field.onChange(o?.value ?? '')}
              />
            )}
          />

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <Input
              type="number"
              name="amount"
              label="Amount"
              required
              register={register}
              errors={errors.amount}
            outlined />
            <Controller
              name="currency"
              control={control}
              render={({ field }) => (
                <Select
                  label="Currency"
                  options={[
                    { value: 'XAF', label: 'XAF' },
                    { value: 'USD', label: 'USD' },
                    { value: 'EUR', label: 'EUR' },
                  ]}
                  selectedValue={field.value}
                  onChange={(next: string) => {
                    field.onChange(next);
                    setValue('exchangeRate', undefined);
                  }}
                  bg="bg-white"
                />
              )}
            />
          </div>

          {foreign ? (
            <div className="grid grid-cols-1 items-end gap-3 sm:grid-cols-2">
              <Input
                type="number"
                name="exchangeRate"
                label={`1 ${currency} in FCFA`}
                required
                register={register}
                errors={errors.exchangeRate}
                outlined
              />
              <p className="flex h-10 items-center text-sm text-muted-foreground" aria-live="polite">
                {inFcfa ? <>In the books: <span className="ml-1 font-medium text-foreground">{formatMoney(inFcfa, 'XAF')}</span></> : 'Enter the amount and the rate'}
              </p>
            </div>
          ) : null}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <FormDatePicker
              control={control}
              name="transactionDate"
              id="transactionDate"
              label="Date"
              required
            outlined />
            <Controller
              name="entryType"
              control={control}
              render={({ field }) => (
                <Select
                  label="Entry type"
                  options={[
                    { value: 'RECEIPT', label: 'Receipt' },
                    { value: 'PAYMENT', label: 'Payment' },
                    // Only on old entries: a new transfer has its own form.
                    ...(entry?.entryType === 'TRANSFER' ? [{ value: 'TRANSFER', label: 'Transfer (old)' }] : []),
                  ]}
                  selectedValue={field.value}
                  onChange={field.onChange}
                  bg="bg-white"
                />
              )}
            />
          </div>

          <Controller
            name="cashAccountId"
            control={control}
            render={({ field }) => (
              <SearchSelect
                label="Cash / bank account"
                options={cashOptions}
                value={cashOptions.find((o) => o.value === field.value)}
                onChange={(o) => field.onChange(o?.value ?? '')}
                placeholder={accountsLoading ? 'Loading accounts…' : 'Default cash account'}
              />
            )}
          />

          <Input
            type="text"
            name="counterparty"
            label="Counterparty"
            placeholder="Customer, vendor or person"
            register={register}
          outlined />
          <div>
            <Input
              type="text"
              name="reference"
              label="Reference"
              placeholder="Receipt or voucher number"
              register={register}
              outlined
            />
            <GenerateNumberButton
              onGenerate={(value) => setValue('reference', value, { shouldDirty: true })}
            />
          </div>
          <Input
            type="text"
            name="narration"
            label="Narration"
            placeholder="What was this for?"
            register={register}
          outlined />

          <div className="flex justify-end gap-2 pt-4">
            <Button text="Cancel" type="button" theme="gray" color onClick={onClose} />
            <Button
              text={isEdit ? 'Save changes' : 'Record entry'}
              type="submit"
              isLoading={pending}
              disabled={pending}
            />
          </div>
        </form>
      </SheetContent>
    </Sheet>
  );
};

export default CashbookEntrySheet;
