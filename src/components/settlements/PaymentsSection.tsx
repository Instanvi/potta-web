'use client';

import { useState } from 'react';
import Button from '@potta/components/button';
import Input from '@potta/components/input';
import { useCan } from '@/components/auth/can';
import { useDeposits, useSettlement, useUseDeposit, useVoidPayment, type DepositSide, type DocumentPayment } from '@/hooks/use-settlements';
import { formatMoney } from '@/lib/money';
import { cn } from '@/lib/utils';

/** Payments on an approved invoice or bill: what came, what is owed, and deposits that can still be used. */
export function PaymentsSection({ documentId, partyId, side, currency }: { documentId: string; partyId?: string; side: DepositSide; currency?: string }) {
  const { canAccess } = useCan();
  const { data } = useSettlement(documentId);
  const open = data?.open ?? 0;
  const { data: deposits } = useDeposits({ side, partyId, unused: 'true', limit: 20 }, !!partyId && open > 0);
  const use = useUseDeposit();
  const takeBack = useVoidPayment(documentId);
  const [undo, setUndo] = useState<DocumentPayment | null>(null);
  const [reason, setReason] = useState('');
  if (!data) return null;
  const resource = side === 'SUPPLIER' ? 'Bill' : 'Invoice';
  const mayUse = canAccess(resource, side === 'SUPPLIER' ? 'pay' : 'update');
  const mayUndo = canAccess(resource, 'approve');
  const usable = deposits?.data ?? [];

  return (
    <section aria-label="Payments">
      <h3 className="mb-2 text-xs font-medium uppercase tracking-wide text-muted-foreground">Payments</h3>
      <div className="border border-[#EEEEEE]">
        <dl className="grid grid-cols-3 divide-x divide-[#EEEEEE] text-sm">
          {(
            [
              ['Total', data.total],
              ['Paid', data.settled],
              ['Still owed', data.open],
            ] as const
          ).map(([label, value]) => (
            <div key={label} className="px-3 py-2.5">
              <dt className="text-xs text-muted-foreground">{label}</dt>
              <dd className={cn('mt-0.5 font-medium tabular-nums', label === 'Still owed' && value > 0 && 'text-destructive')}>{formatMoney(value, currency)}</dd>
            </div>
          ))}
        </dl>
        {data.payments.map((payment) => (
          <div key={payment.journalEntryId} className="flex flex-wrap items-center gap-x-4 gap-y-1 border-t border-[#EEEEEE] px-3 py-2 text-sm">
            <span className="tabular-nums text-muted-foreground">{new Date(`${payment.date}T00:00:00`).toLocaleDateString()}</span>
            <span className={cn('font-medium tabular-nums', payment.voided && 'text-muted-foreground line-through')}>{formatMoney(payment.amount, currency)}</span>
            <span className="min-w-0 flex-1 text-muted-foreground">
              {payment.kind === 'DEPOSIT' ? 'From a deposit' : 'Payment'}
              {payment.voided ? ', taken back' : ''}
            </span>
            {!payment.voided && mayUndo ? (
              <button
                type="button"
                className="text-sm font-medium text-destructive hover:underline"
                onClick={() => {
                  setReason('');
                  setUndo(payment);
                }}
              >
                Take back
              </button>
            ) : null}
          </div>
        ))}
        {undo ? (
          <form
            className="space-y-3 border-t border-[#EEEEEE] bg-red-50/60 px-3 py-3"
            onSubmit={(e) => {
              e.preventDefault();
              takeBack.mutate({ journalEntryId: undo.journalEntryId, reason: reason.trim() }, { onSuccess: () => setUndo(null) });
            }}
          >
            <p className="text-sm">
              Take back {formatMoney(undo.amount, currency)}? It will be owed again.
              {undo.kind === 'DEPOSIT' ? ' The deposit can be used again.' : ''}
            </p>
            <Input type="text" name="reason" label="Why?" required value={reason} onchange={(e) => setReason(e.target.value)} outlined />
            <div className="flex justify-end gap-2">
              <Button text="Keep it" type="button" theme="gray" color onClick={() => setUndo(null)} />
              <Button text="Take back" type="submit" theme="danger" disabled={reason.trim().length < 3 || takeBack.isPending} isLoading={takeBack.isPending} />
            </div>
          </form>
        ) : null}
        {mayUse && open > 0
          ? usable.map((deposit) => (
              <div key={deposit.uuid} className="flex flex-wrap items-center justify-between gap-3 border-t border-[#EEEEEE] bg-brand-subtle px-3 py-2 text-sm">
                <span>
                  Deposit {deposit.number}: <span className="font-medium tabular-nums">{formatMoney(deposit.left)}</span> not used yet
                </span>
                <Button
                  text={`Use ${formatMoney(Math.min(deposit.left, open))}`}
                  type="button"
                  disabled={use.isPending}
                  onClick={() => use.mutate({ id: deposit.uuid, invoiceId: documentId })}
                />
              </div>
            ))
          : null}
      </div>
    </section>
  );
}
