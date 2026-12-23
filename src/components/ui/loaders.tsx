import * as React from 'react';
import { cn } from '@potta/lib/utils';

/** Small circular ring spinner in the brand green (same as the hub and Pay). */
export function AppSpinner({ className, size = 20 }: { className?: string; size?: number }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      className={cn('shrink-0 animate-spin text-[var(--brand)]', className)}
      aria-hidden
    >
      <circle cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="3" className="opacity-20" />
      <path d="M22 12a10 10 0 0 0-10-10" stroke="currentColor" strokeWidth="3" strokeLinecap="round" />
    </svg>
  );
}

/** Route / full-page loader (loading.tsx, auth handoff, guarded pages). */
export function PageLoader({
  className,
  compact = false,
  label = 'Loading…',
  message,
}: {
  className?: string;
  /** Shorter block for loaders inside a page section. */
  compact?: boolean;
  label?: string;
  /** Visible caption under the spinner. */
  message?: string;
}) {
  return (
    <div
      role="status"
      aria-live="polite"
      aria-busy="true"
      className={cn(
        'flex w-full flex-col items-center justify-center gap-3',
        compact ? 'min-h-[40vh] py-16' : 'min-h-screen bg-white',
        className,
      )}
    >
      <AppSpinner size={compact ? 28 : 36} />
      {message ? <p className="text-sm text-black/60">{message}</p> : <span className="sr-only">{label}</span>}
    </div>
  );
}

/** One grey shape. A span, so it can also stand in for a figure inside a line of text. */
export function Skeleton({ className, ...props }: React.ComponentProps<'span'>) {
  return (
    <span
      data-slot="skeleton"
      aria-hidden
      className={cn('block animate-pulse rounded-[2px] bg-black/[0.07]', className)}
      {...props}
    />
  );
}

/** What a column holds, guessed from its name, so its placeholder has the right shape. */
const CELL_KINDS: Array<[RegExp, string]> = [
  [/^select\b/i, 'check'],
  [/^rowNumber\b/i, 'index'],
  [/^actions?\b|^menu\b/i, 'actions'],
  [/status|state\b|active|priority|decision/i, 'badge'],
  [/image|photo|logo/i, 'image'],
  [/date|issued|due|created|updated|received|started|finished|period|expiry|as ?of|\btime\b|start|end\b/i, 'date'],
  [/amount|total|balance|debit|credit|price|cost|paid|value|money|salary/i, 'money'],
  [/qty|quantity|inventory|stock|count|rate|tax|reorder|products\b|usage|limit/i, 'number'],
  [/e-?mail/i, 'email'],
  [/phone|telephone/i, 'phone'],
  [/number|code|\bid\b|no\.|#|ref|sku|entry|bill\b|invoice\b/i, 'code'],
  [/description|narration|memo|reason|notification|message|issue|what/i, 'text'],
  [/name|customer|vendor|supplier|party|employee|cashier|paid ?to|item|actor|account/i, 'name'],
];

export const skeletonKind = (id: string, header?: unknown) => {
  const name = `${id} ${typeof header === 'string' ? header : ''}`;
  return CELL_KINDS.find(([pattern]) => pattern.test(name))?.[1] ?? 'short';
};

/** Placeholder for one table cell. */
export function CellSkeleton({ kind, row }: { kind: string; row: number }) {
  const vary = (...widths: string[]) => widths[row % widths.length];
  switch (kind) {
    case 'check':
      return <Skeleton className="mx-auto size-4" />;
    case 'index':
      return <Skeleton className="mx-auto h-3 w-3" />;
    case 'actions':
      return (
        <span className="flex justify-center gap-0.5">
          {[0, 1, 2].map((i) => (
            <Skeleton key={i} className="size-1 rounded-full bg-black/20" />
          ))}
        </span>
      );
    case 'badge':
      return <Skeleton className={cn('h-6 rounded-full', vary('w-20', 'w-16', 'w-24'))} />;
    case 'image':
      return <Skeleton className="size-9" />;
    case 'date':
      return <Skeleton className="h-3.5 w-20" />;
    case 'money':
      return <Skeleton className={cn('h-3.5', vary('w-20', 'w-16', 'w-24', 'w-14'))} />;
    case 'number':
      return <Skeleton className={cn('h-3.5', vary('w-8', 'w-6', 'w-10'))} />;
    case 'email':
      return <Skeleton className={cn('h-3.5', vary('w-36', 'w-44', 'w-32'))} />;
    case 'phone':
      return <Skeleton className="h-3.5 w-28" />;
    case 'code':
      return <Skeleton className={cn('h-3.5', vary('w-20', 'w-24'))} />;
    case 'text':
      return <Skeleton className={cn('h-3.5 max-w-64', vary('w-11/12', 'w-2/3', 'w-4/5', 'w-1/2'))} />;
    case 'name':
      return (
        <span className="flex max-w-48 gap-1.5">
          <Skeleton className={cn('h-3.5', vary('w-1/2', 'w-1/3', 'w-2/5'))} />
          <Skeleton className={cn('h-3.5', vary('w-1/4', 'w-2/5', 'w-1/3'))} />
        </span>
      );
    default:
      return <Skeleton className={cn('h-3.5', vary('w-16', 'w-20', 'w-14'))} />;
  }
}

const DEFAULT_KINDS = ['code', 'name', 'date', 'money', 'badge', 'money', 'short', 'date'];

/** Table placeholder for when the columns are not known yet. */
export function TableSkeleton({
  rows = 8,
  columns = 5,
  kinds,
  className,
}: {
  rows?: number;
  columns?: number;
  /** What each column holds, e.g. ['date', 'name', 'money']. Replaces `columns`. */
  kinds?: string[];
  className?: string;
}) {
  const shown = kinds ?? Array.from({ length: columns }, (_, i) => DEFAULT_KINDS[i % DEFAULT_KINDS.length]);
  return (
    <div role="status" aria-busy="true" className={cn('overflow-hidden rounded-[2px] border border-[#EEEEEE] bg-white', className)}>
      <div className="flex h-12 items-center gap-6 border-b border-[#EEEEEE] bg-table-head px-4">
        {shown.map((_, c) => (
          <div key={c} className={cn('flex-1', c > 2 && 'max-sm:hidden')}>
            <Skeleton className={cn('h-3', ['w-16', 'w-20', 'w-12'][c % 3])} />
          </div>
        ))}
      </div>
      {Array.from({ length: rows }).map((_, r) => (
        <div key={r} className="flex h-12 items-center gap-6 border-b border-[#EEEEEE] px-4 last:border-b-0">
          {shown.map((kind, c) => (
            <div key={c} className={cn('flex-1', c > 2 && 'max-sm:hidden')}>
              <CellSkeleton kind={kind} row={r + c} />
            </div>
          ))}
        </div>
      ))}
      <span className="sr-only">Loading…</span>
    </div>
  );
}

/** List / feed placeholder (notifications, history). */
export function ListSkeleton({ rows = 4, className }: { rows?: number; className?: string }) {
  return (
    <div aria-busy="true" className={cn('space-y-4', className)}>
      {Array.from({ length: rows }).map((_, i) => (
        <div key={i} className="flex items-start gap-3">
          <Skeleton className="h-10 w-10 shrink-0" />
          <div className="flex-1 space-y-2 pt-0.5">
            <Skeleton className="h-3.5 w-1/3" />
            <Skeleton className="h-3 w-2/3" />
          </div>
        </div>
      ))}
    </div>
  );
}
