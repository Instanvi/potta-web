'use client';

import { useState } from 'react';
import { formatDate, toDateInput } from '@/app/(routes)/_shared/format';
import { formatMoney } from '@/app/(routes)/account_payables/utils/format';
import { Button } from '@/components/shadcn/button';
import { DatePicker } from '@/components/ui/date-picker';
import { Sheet, SheetContent, SheetFooter, SheetHeader, SheetTitle } from '@/components/ui/sheet';
import { FIELD_INPUT, FIELD_LABEL } from '@/lib/field-styles';
import { usePayExpense } from '../_hooks';
import type { Expense } from '../_utils/types';
import { CashAccountSelect } from './CashAccountSelect';

export function PayExpenseSheet({ expense, onClose }: { expense: Expense; onClose: () => void }) {
  const [accountId, setAccountId] = useState(expense.paymentAccountId ?? '');
  const [date, setDate] = useState(toDateInput(new Date()));
  const [reference, setReference] = useState('');
  const pay = usePayExpense();

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    pay.mutate(
      {
        id: expense.uuid,
        data: { paymentAccountId: accountId || undefined, paymentDate: date, reference: reference.trim() || undefined },
      },
      { onSuccess: onClose },
    );
  };

  return (
    <Sheet open onOpenChange={(open) => !open && onClose()}>
      <SheetContent side="right" className="bg-white">
        <SheetHeader>
          <SheetTitle>Pay expense</SheetTitle>
        </SheetHeader>
        <form onSubmit={submit} className="flex min-h-0 flex-1 flex-col">
          <div className="mt-6 min-h-0 flex-1 space-y-4 overflow-y-auto">
            <div className="rounded-md bg-brand-subtle p-4">
              <p className="text-xs text-muted-foreground">{expense.merchant || expense.description}</p>
              <p className="mt-1 text-xl font-medium tabular-nums">{formatMoney(expense.amount, expense.currency)}</p>
              <p className="mt-1 text-xs text-muted-foreground">
                {[expense.category, expense.date && formatDate(expense.date)].filter(Boolean).join(' · ')}
              </p>
            </div>
            <CashAccountSelect value={accountId} onChange={setAccountId} />
            <DatePicker label="Payment date" value={date} onChange={setDate} />
            <label className="block">
              <span className={FIELD_LABEL}>Payment reference (optional)</span>
              <input value={reference} onChange={(e) => setReference(e.target.value)} maxLength={100} className={FIELD_INPUT} />
            </label>
            <p className="text-xs text-muted-foreground">
              This records the payment in your books. It does not send any money.
            </p>
          </div>
          <SheetFooter className="mt-4 gap-2">
            <Button type="button" variant="outline" onClick={onClose}>
              Cancel
            </Button>
            <Button type="submit" disabled={pay.isPending}>
              {pay.isPending ? 'Saving…' : 'Record payment'}
            </Button>
          </SheetFooter>
        </form>
      </SheetContent>
    </Sheet>
  );
}
