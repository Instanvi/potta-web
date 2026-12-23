'use client';

import { useState } from 'react';
import { toast } from 'sonner';
import { toDateInput } from '@/app/(routes)/_shared/format';
import useGetAllVendors from '@/app/(routes)/vendors/hooks/useGetAllVendors';
import { Button } from '@/components/shadcn/button';
import { DatePicker } from '@/components/ui/date-picker';
import { Sheet, SheetContent, SheetFooter, SheetHeader, SheetTitle } from '@/components/ui/sheet';
import { accountLabel, expenseAccounts } from '@/lib/chart-accounts';
import { FIELD_INPUT, FIELD_LABEL, FIELD_NO_SPIN, FIELD_SELECT, FIELD_TEXTAREA } from '@/lib/field-styles';
import { cn } from '@/lib/utils';
import { useChartAccounts, useCreateExpense, useUpdateExpense } from '../_hooks';
import { EXPENSE_CATEGORIES, type Expense, type ExpenseInput } from '../_utils/types';
import { CashAccountSelect } from './CashAccountSelect';

const day = (value?: string | null) => (value ? value.slice(0, 10) : toDateInput(new Date()));

function initialForm(expense?: Expense) {
  return {
    amount: expense ? String(Number(expense.amount)) : '',
    merchant: expense?.merchant ?? '',
    category: expense?.category ?? '',
    date: day(expense?.transactionDate ?? expense?.date),
    payNow: expense ? expense.status !== 'unpaid' : true,
    refund: expense?.type === 'credit',
    paymentAccountId: expense?.paymentAccountId ?? '',
    expenseAccountId: expense?.expenseAccountId ?? '',
    description: expense?.description ?? '',
    reference: expense?.reference ?? '',
    notes: expense?.notes ?? '',
  };
}

/** Enter an expense, paid now or to be paid later, or correct one. Mount with a new `key` per expense. */
export function ExpenseSheet({ expense, onClose }: { expense?: Expense; onClose: () => void }) {
  const [form, setForm] = useState(() => initialForm(expense));
  const set = <K extends keyof typeof form>(key: K, value: (typeof form)[K]) => setForm((f) => ({ ...f, [key]: value }));
  const { data: chart = [] } = useChartAccounts();
  const { data: vendors } = useGetAllVendors({ page: 1, limit: 100 });
  const create = useCreateExpense();
  const update = useUpdateExpense();
  const saving = create.isPending || update.isPending;
  const categories =
    form.category && !EXPENSE_CATEGORIES.includes(form.category) ? [form.category, ...EXPENSE_CATEGORIES] : EXPENSE_CATEGORIES;

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    const description = form.description.trim() || form.merchant.trim();
    if (!(Number(form.amount) > 0)) return void toast.error('Enter an amount greater than zero');
    if (!description) return void toast.error('Enter who was paid or what it was for');
    if (!form.category && !form.expenseAccountId) return void toast.error('Choose a category');

    const payNow = form.payNow || form.refund;
    const data: ExpenseInput = {
      amount: Number(form.amount),
      description,
      transactionDate: form.date,
      merchant: form.merchant.trim(),
      category: form.category || undefined,
      type: form.refund ? 'credit' : 'debit',
      reference: form.reference.trim(),
      notes: form.notes.trim(),
      payNow,
      expenseAccountId: form.expenseAccountId || undefined,
      paymentAccountId: (payNow && form.paymentAccountId) || undefined,
    };
    if (expense) update.mutate({ id: expense.uuid, data }, { onSuccess: onClose });
    else create.mutate(data, { onSuccess: onClose });
  };

  return (
    <Sheet open onOpenChange={(open) => !open && onClose()}>
      <SheetContent side="right" className="bg-white">
        <SheetHeader>
          <SheetTitle>{expense ? 'Edit expense' : 'New expense'}</SheetTitle>
        </SheetHeader>
        <form onSubmit={submit} className="flex min-h-0 flex-1 flex-col">
          <div className="mt-6 min-h-0 flex-1 space-y-4 overflow-y-auto">
            <div className="grid grid-cols-2 gap-3">
              <label className="block">
                <span className={FIELD_LABEL}>Amount (XAF)</span>
                <input
                  type="number"
                  min={0}
                  step="any"
                  autoFocus
                  value={form.amount}
                  onChange={(e) => set('amount', e.target.value)}
                  className={cn(FIELD_INPUT, FIELD_NO_SPIN)}
                />
              </label>
              <DatePicker label="Date" value={form.date} onChange={(v) => set('date', v)} />
            </div>
            <label className="block">
              <span className={FIELD_LABEL}>{form.refund ? 'Received from' : 'Paid to'}</span>
              <input
                list="expense-suppliers"
                value={form.merchant}
                onChange={(e) => set('merchant', e.target.value)}
                placeholder="Supplier, shop or person"
                maxLength={150}
                className={FIELD_INPUT}
              />
              <datalist id="expense-suppliers">
                {(vendors?.data ?? []).map((v) => (
                  <option key={v.uuid} value={v.name} />
                ))}
              </datalist>
            </label>
            <label className="block">
              <span className={FIELD_LABEL}>Category</span>
              <select
                value={form.category}
                onChange={(e) => setForm((f) => ({ ...f, category: e.target.value, expenseAccountId: '' }))}
                className={FIELD_SELECT}
              >
                <option value="">Choose a category</option>
                {categories.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </label>

            {!form.refund ? (
              <fieldset>
                <legend className={FIELD_LABEL}>Payment</legend>
                <div className="grid grid-cols-2 gap-3">
                  {([true, false] as const).map((now) => (
                    <label
                      key={String(now)}
                      className={cn(
                        'cursor-pointer rounded-md border p-3 text-sm',
                        form.payNow === now ? 'border-primary bg-brand-subtle' : 'border-black/[0.08]',
                      )}
                    >
                      <input
                        type="radio"
                        name="payNow"
                        className="sr-only"
                        checked={form.payNow === now}
                        onChange={() => set('payNow', now)}
                      />
                      <span className="block font-medium">{now ? 'Already paid' : 'Pay later'}</span>
                      <span className="mt-0.5 block text-xs text-muted-foreground">
                        {now ? 'The money has left' : 'Record it now, pay when due'}
                      </span>
                    </label>
                  ))}
                </div>
              </fieldset>
            ) : null}
            {form.payNow || form.refund ? (
              <CashAccountSelect
                label={form.refund ? 'Received in' : 'Paid from'}
                value={form.paymentAccountId}
                onChange={(id) => set('paymentAccountId', id)}
              />
            ) : null}

            <label className="block">
              <span className={FIELD_LABEL}>What was it for? (optional)</span>
              <input
                value={form.description}
                onChange={(e) => set('description', e.target.value)}
                maxLength={255}
                className={FIELD_INPUT}
              />
            </label>
            <label className="block">
              <span className={FIELD_LABEL}>Reference (optional)</span>
              <input
                value={form.reference}
                onChange={(e) => set('reference', e.target.value)}
                placeholder="Receipt number"
                maxLength={100}
                className={FIELD_INPUT}
              />
            </label>
            <details className="group">
              <summary className="cursor-pointer text-sm text-primary">More options</summary>
              <div className="mt-3 space-y-4">
                <label className="block">
                  <span className={FIELD_LABEL}>Expense account</span>
                  <select
                    value={form.expenseAccountId}
                    onChange={(e) => set('expenseAccountId', e.target.value)}
                    className={FIELD_SELECT}
                  >
                    <option value="">Chosen from the category</option>
                    {expenseAccounts(chart).map((a) => (
                      <option key={a.uuid} value={a.uuid}>
                        {accountLabel(a)}
                      </option>
                    ))}
                  </select>
                </label>
                <label className="flex items-center gap-2 text-sm">
                  <input type="checkbox" checked={form.refund} onChange={(e) => set('refund', e.target.checked)} />
                  This is a refund we received
                </label>
                <label className="block">
                  <span className={FIELD_LABEL}>Notes</span>
                  <textarea value={form.notes} onChange={(e) => set('notes', e.target.value)} className={FIELD_TEXTAREA} />
                </label>
              </div>
            </details>
          </div>
          <SheetFooter className="mt-4 gap-2">
            <Button type="button" variant="outline" onClick={onClose}>
              Cancel
            </Button>
            <Button type="submit" disabled={saving}>
              {saving ? 'Saving…' : expense ? 'Save changes' : 'Save expense'}
            </Button>
          </SheetFooter>
        </form>
      </SheetContent>
    </Sheet>
  );
}
