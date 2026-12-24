'use client';

import { useCan } from '@/components/auth/can';
import { useCreditSettings, useCustomerCredit } from '@/hooks/use-credit';
import { formatMoney } from '@/lib/money';
import { cn } from '@/lib/utils';

/** What the chosen customer owes, and whether this sale still fits. A manager can give a reason to go over. */
export function CustomerCreditLine({
  customerId,
  amount,
  alreadyCounted = 0,
  reason,
  onReason,
}: {
  customerId: string;
  /** Total of the document. */
  amount: number;
  /** Part of the debt that is this same document, when it is edited. */
  alreadyCounted?: number;
  reason: string;
  onReason: (reason: string) => void;
}) {
  const { canAccess } = useCan();
  const { data: credit } = useCustomerCredit(customerId);
  const { data: settings } = useCreditSettings();
  if (!customerId || !credit) return null;
  const used = Math.max(0, credit.used - alreadyCounted);
  const over = credit.limit !== null && used + amount > credit.limit;
  const late = settings?.maxDaysLate != null && credit.daysLate > settings.maxDaysLate;
  if (!used && credit.limit === null && !credit.hold) return null;

  const blocked = credit.hold || (settings?.mode === 'BLOCK' && (over || late));
  const problem = credit.hold
    ? 'This customer is on hold and cannot buy on credit.'
    : over
      ? `This invoice goes over the credit limit by ${formatMoney(used + amount - (credit.limit ?? 0))}.`
      : late
        ? `This customer has an invoice that is ${credit.daysLate} days late.`
        : null;

  return (
    <div className="space-y-2 text-sm">
      <p className={cn('text-muted-foreground', problem && 'text-foreground')}>
        Owes <span className="font-medium tabular-nums">{formatMoney(used)}</span>
        {credit.limit !== null ? (
          <>
            {' '}
            of <span className="tabular-nums">{formatMoney(credit.limit)}</span>
          </>
        ) : null}
      </p>
      {problem ? (
        <p role="status" className={cn('rounded-[2px] px-3 py-2', blocked ? 'bg-red-50 text-red-900' : 'bg-amber-50 text-amber-900')}>
          {problem}
        </p>
      ) : null}
      {blocked && canAccess('Invoice', 'approve') ? (
        <label className="block">
          <span className="text-sm">Allow it anyway, because</span>
          <input
            type="text"
            value={reason}
            onChange={(e) => onReason(e.target.value)}
            placeholder="Reason, kept on the invoice"
            className="mt-1 h-10 w-full rounded-[2px] border border-input bg-white px-3 text-sm outline-none focus:border-primary"
          />
        </label>
      ) : null}
    </div>
  );
}
