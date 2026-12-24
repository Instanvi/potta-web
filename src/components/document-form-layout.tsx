'use client';

import { ReactNode, useState } from 'react';
import { cn } from '@potta/lib/utils';
import { formatMoney } from '@/lib/money';

/** Column of cards every document form is made of. Its parts follow the width of the form (`form-md:`). */
export function DocumentFormShell({ className, children }: { className?: string; children: ReactNode }) {
  return (
    <div className="form-width">
      <div className={cn('mx-auto flex w-full max-w-4xl flex-col gap-3 px-3 py-4 form-md:px-6 form-md:py-5', className)}>{children}</div>
    </div>
  );
}

/** Fields next to each other as far as the form is wide enough. */
export function DocumentFields({ columns = 2, className, children }: { columns?: 2 | 3 | 4; className?: string; children: ReactNode }) {
  return (
    <div
      className={cn(
        'grid grid-cols-1 gap-x-4 gap-y-4 form-md:grid-cols-2',
        columns === 3 && 'form-lg:grid-cols-3',
        columns === 4 && 'form-lg:grid-cols-4',
        className,
      )}
    >
      {children}
    </div>
  );
}

/** Fields that are seldom needed. Opens by itself when one of them has an error. */
export function DocumentMoreFields({
  title = 'More details',
  hint,
  invalid,
  children,
}: {
  title?: string;
  /** What is inside, or what is already filled in. */
  hint?: string;
  invalid?: boolean;
  children: ReactNode;
}) {
  const [opened, setOpened] = useState(false);
  const open = opened || Boolean(invalid);
  return (
    <section className="rounded-[2px] border border-black/[0.08] bg-white">
      <button
        type="button"
        aria-expanded={open}
        onClick={() => setOpened(!open)}
        className="flex w-full items-center gap-2 px-4 py-3 text-left text-sm hover:bg-black/[0.02] form-md:px-5"
      >
        <span className="font-medium">{title}</span>
        {hint && !open ? <span className="min-w-0 flex-1 truncate text-muted-foreground">{hint}</span> : <span className="flex-1" />}
        <i className={cn('ri-arrow-down-s-line text-lg text-muted-foreground transition-transform', open && 'rotate-180')} />
      </button>
      {open ? <div className="space-y-4 border-t border-black/[0.06] px-4 py-4 form-md:px-5">{children}</div> : null}
    </section>
  );
}

/** Subtotal, discount, tax and total under the items. */
export function DocumentTotals({
  subtotal,
  discount = 0,
  tax,
  total,
  currency,
  totalLabel = 'Total',
}: {
  subtotal: number;
  discount?: number;
  tax: number;
  total: number;
  currency: string;
  totalLabel?: string;
}) {
  const rows: Array<[string, string]> = [
    ['Subtotal', formatMoney(subtotal, currency)],
    ...(discount > 0 ? ([['Discount', `−${formatMoney(discount, currency)}`]] as Array<[string, string]>) : []),
    ['Tax', formatMoney(tax, currency)],
  ];
  return (
    <dl className="ml-auto w-full max-w-xs space-y-2 text-sm">
      {rows.map(([label, value]) => (
        <div key={label} className="flex justify-between gap-4 text-muted-foreground">
          <dt>{label}</dt>
          <dd className="tabular-nums text-foreground">{value}</dd>
        </div>
      ))}
      <div className="flex justify-between gap-4 border-t border-black/[0.08] pt-2.5 text-base font-medium">
        <dt>{totalLabel}</dt>
        <dd className="tabular-nums text-primary">{formatMoney(total, currency)}</dd>
      </div>
    </dl>
  );
}

/** Green action bar: Cancel | center links | Save / Save and send.
 * Prefer placing outside the scroll region (flex sibling) so Save stays visible;
 * `sticky` still helps when the bar lives inside an overflow container.
 */
export function DocumentFormFooter({
  left,
  center,
  right,
}: {
  left?: ReactNode;
  center?: ReactNode;
  right?: ReactNode;
}) {
  return (
    <div className="sticky bottom-0 z-30 shrink-0 border-t border-primary/30 bg-primary px-4 py-3 md:px-6">
      <div className="mx-auto flex w-full max-w-4xl flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2">{left}</div>
        {center ? (
          <div className="order-last flex w-full flex-wrap items-center justify-center gap-4 md:order-none md:w-auto">
            {center}
          </div>
        ) : null}
        <div className="ml-auto flex flex-wrap items-center gap-2">{right}</div>
      </div>
    </div>
  );
}

export function DocumentFormCard({
  className,
  children,
  flush,
}: {
  className?: string;
  children: ReactNode;
  /** Drop outer card chrome when nested inside the white document sheet. */
  flush?: boolean;
}) {
  return (
    <section
      className={cn(
        flush
          ? 'rounded-[2px] border border-black/[0.08] bg-white px-4 py-4 form-md:px-5 form-md:py-5'
          : 'rounded-[2px] border border-black/[0.08] bg-white p-5 shadow-sm md:p-6',
        className,
      )}
    >
      {children}
    </section>
  );
}

export function DocumentBalanceDue({
  label = 'Balance due',
  amount,
}: {
  label?: string;
  amount: ReactNode;
}) {
  return (
    <div className="text-right">
      <p className="text-[11px] font-semibold uppercase tracking-[0.08em] text-black/45">{label}</p>
      <p className="mt-1 whitespace-nowrap text-2xl font-medium tabular-nums text-foreground">{amount}</p>
    </div>
  );
}

export function DocumentSectionTitle({ children }: { children: ReactNode }) {
  return <h3 className="mb-3 text-sm font-medium text-foreground">{children}</h3>;
}

export function DocumentFooterLink({
  children,
  onClick,
  href,
}: {
  children: ReactNode;
  onClick?: () => void;
  href?: string;
}) {
  const className =
    'text-sm text-white/90 underline-offset-2 hover:text-white hover:underline';
  if (href) {
    return (
      <a href={href} className={className}>
        {children}
      </a>
    );
  }
  return (
    <button type="button" onClick={onClick} className={className}>
      {children}
    </button>
  );
}
