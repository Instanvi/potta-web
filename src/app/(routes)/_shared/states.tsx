import { ReactNode } from 'react';
import { InlineLoader } from '@potta/components/ui/loaders';
import { cn } from '@potta/lib/utils';

export const LoadingState = ({ label = 'Loading…' }: { label?: string }) => <InlineLoader label={label} />;

/** Page canvas used by every books page (payroll DashboardPage). */
export const PageContainer = ({ children, className }: { children: ReactNode; className?: string }) => (
  <div className={cn('min-h-full bg-white p-5 md:p-6', className)}>{children}</div>
);

/**
 * List page toolbar: search/filters on the left, actions (lime Export, green primary) on the right.
 * Pass a DynamicFilter with className="p-0" as `children`.
 */
export const ListToolbar = ({
  children,
  actions,
  className,
}: {
  children?: ReactNode;
  actions?: ReactNode;
  className?: string;
}) => (
  <div className={cn('flex w-full max-w-[1280px] flex-col gap-3 md:flex-row md:items-center md:justify-between', className)}>
    <div className="flex min-w-0 flex-1 flex-wrap items-center gap-3">{children}</div>
    {actions && <div className="flex shrink-0 flex-wrap items-center justify-end gap-3">{actions}</div>}
  </div>
);

/** White content block (payroll DashboardPanel). */
export const Panel = ({ children, className }: { children: ReactNode; className?: string }) => (
  <div className={cn('dashboard-panel', className)}>{children}</div>
);

/** KPI card: small label over a large tabular value. */
export const StatCard = ({
  label,
  value,
  hint,
  tone,
  size = 'default',
}: {
  label: string;
  value: ReactNode;
  hint?: ReactNode;
  tone?: 'default' | 'success' | 'destructive';
  /** `lg` — roomier padding and type for Books overview / dashboards. */
  size?: 'default' | 'lg';
}) => (
  <div
    className={cn(
      'dashboard-panel h-full',
      size === 'lg' ? 'min-h-[132px] px-6 py-5' : 'p-4',
    )}
  >
    <p
      className={cn(
        'text-muted-foreground',
        size === 'lg' ? 'text-sm font-normal leading-snug' : 'text-xs',
      )}
    >
      {label}
    </p>
    <p
      className={cn(
        'font-medium tabular-nums tracking-tight',
        size === 'lg' ? 'mt-3 text-[1.75rem] leading-none sm:text-[2rem]' : 'mt-1 text-2xl',
        tone === 'success' && 'text-success',
        tone === 'destructive' && 'text-destructive',
      )}
    >
      {value}
    </p>
    {hint && (
      <p className={cn('text-muted-foreground', size === 'lg' ? 'mt-2 text-sm' : 'mt-1 text-[11px]')}>
        {hint}
      </p>
    )}
  </div>
);

export const EmptyState = ({
  title,
  description,
  action,
  variant = 'card',
}: {
  title: string;
  description?: ReactNode;
  action?: ReactNode;
  /** `plain` for use inside an existing report shell (no nested card). */
  variant?: 'card' | 'plain';
}) => (
  <div
    className={cn(
      'flex flex-col items-center justify-center gap-2 px-6 py-16 text-center',
      variant === 'card' && 'dashboard-panel shadow-card',
    )}
  >
    <p className="text-base font-medium text-black">{title}</p>
    {description && <p className="text-sm text-black/70">{description}</p>}
    {action && <div className="mt-2">{action}</div>}
  </div>
);

export const ErrorState = ({
  error,
  onRetry,
}: {
  error: unknown;
  onRetry?: () => void;
}) => {
  const err = error as any;
  const raw = err?.response?.data?.message ?? err?.message;
  const message = Array.isArray(raw) ? raw.join(', ') : raw || 'Something went wrong';
  return (
    <div className="dashboard-panel flex flex-col items-center justify-center gap-3 px-6 py-12 text-center">
      <p className="text-base font-medium text-destructive">Could not load data</p>
      <p className="text-sm text-muted-foreground">{message}</p>
      {onRetry && (
        <button
          type="button"
          onClick={onRetry}
          aria-label="Retry"
          title="Retry"
          className="inline-flex size-9 items-center justify-center rounded-[2px] border border-input bg-background text-foreground hover:bg-accent"
        >
          <i className="ri-refresh-line text-base" />
        </button>
      )}
    </div>
  );
};

/**
 * Actions-only page chrome — navbar already owns the title/description.
 * `title` / `description` props are accepted for call-site compatibility but ignored.
 */
export const PageHeader = ({
  actions,
}: {
  title?: string;
  description?: ReactNode;
  actions?: ReactNode;
}) => {
  if (!actions) return null;
  return (
    <div className="mb-5 flex flex-wrap items-center justify-end gap-4">
      <div className="flex shrink-0 flex-wrap items-center gap-2">{actions}</div>
    </div>
  );
};

export type TabItem<T extends string> = { id: T; label: string; count?: number };

/**
 * Page tabs. `underline` (default): mint bar, green underline and count badge on the active tab.
 * `pills`: rounded chips for period pickers (Today, This week, ...).
 */
export const Tabs = <T extends string>({
  tabs,
  value,
  onChange,
  variant = 'underline',
  className,
}: {
  tabs: TabItem<T>[];
  value: T;
  onChange: (id: T) => void;
  variant?: 'underline' | 'pills';
  className?: string;
}) => {
  if (variant === 'pills') {
    return (
      <div role="tablist" className={cn('flex flex-wrap items-center gap-2', className)}>
        {tabs.map((tab) => (
          <button
            key={tab.id}
            type="button"
            role="tab"
            aria-selected={value === tab.id}
            onClick={() => onChange(tab.id)}
            className={cn(
              'h-8 rounded-full border px-3.5 text-xs font-medium transition-colors',
              value === tab.id
                ? 'border-primary bg-primary text-primary-foreground'
                : 'border-black/[0.08] bg-white text-foreground hover:border-primary/40',
            )}
          >
            {tab.label}
          </button>
        ))}
      </div>
    );
  }
  return (
    <div role="tablist" className={cn('mb-5 flex w-full flex-wrap bg-brand-subtle', className)}>
      {tabs.map((tab) => {
        const on = value === tab.id;
        return (
          <button
            key={tab.id}
            type="button"
            role="tab"
            aria-selected={on}
            onClick={() => onChange(tab.id)}
            className={cn(
              'flex h-12 items-center gap-2 whitespace-nowrap border-b-2 px-5 text-sm transition-colors',
              on
                ? 'border-primary font-medium text-primary'
                : 'border-transparent text-muted-foreground hover:text-primary',
            )}
          >
            {tab.label}
            {typeof tab.count === 'number' && (
              <span
                className={cn(
                  'inline-flex h-5 min-w-5 items-center justify-center rounded-full px-1.5 text-[10px] font-medium tabular-nums',
                  on ? 'bg-primary text-primary-foreground' : 'bg-black/10 text-muted-foreground',
                )}
              >
                {tab.count}
              </span>
            )}
          </button>
        );
      })}
    </div>
  );
};

const STATUS_TONES: Record<string, string> = {
  success: 'border-success/60 bg-background text-success',
  danger: 'border-destructive bg-destructive text-white',
  warning: 'border-warning/60 bg-background text-warning',
  neutral: 'border-transparent bg-muted text-muted-foreground',
};

/** Square status badge (payroll status-badge). */
export const StatusBadge = ({
  tone = 'neutral',
  children,
}: {
  tone?: keyof typeof STATUS_TONES;
  children: ReactNode;
}) => (
  <span
    className={cn(
      'inline-flex h-6 items-center gap-1.5 rounded-full border px-2.5 text-xs font-medium',
      STATUS_TONES[tone]
    )}
  >
    {children}
  </span>
);
