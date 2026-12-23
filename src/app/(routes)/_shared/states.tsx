import { TAB_LIST, tabClass } from '@/lib/tab-styles';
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
  <div className={cn('flex w-full flex-col gap-3 md:flex-row md:items-center md:justify-between', className)}>
    <div className="flex min-w-0 flex-1 flex-wrap items-center gap-3">{children}</div>
    {actions && <div className="flex shrink-0 flex-wrap items-center justify-end gap-3">{actions}</div>}
  </div>
);

/** White content block (payroll DashboardPanel). */
export const Panel = ({ children, className }: { children: ReactNode; className?: string }) => (
  <div className={cn('dashboard-panel', className)}>{children}</div>
);

/** Height every stat card shares, so a row of them lines up. Same as the expense app. */
export const STAT_CARD = 'dashboard-panel flex h-full min-h-40 flex-col justify-between gap-4 p-4 sm:p-5';

/** KPI card: label at the top, large tabular value at the bottom. */
export const StatCard = ({
  label,
  value,
  hint,
  tone,
}: {
  label: string;
  value: ReactNode;
  hint?: ReactNode;
  tone?: 'default' | 'success' | 'destructive';
}) => (
  <div className={STAT_CARD}>
    <p className="text-sm text-muted-foreground">{label}</p>
    <div>
      <p
        className={cn(
          'break-words text-lg font-medium sm:text-2xl tabular-nums tracking-tight',
          tone === 'success' && 'text-success',
          tone === 'destructive' && 'text-destructive',
        )}
      >
        {value}
      </p>
      {hint && <p className="mt-1 text-xs text-muted-foreground">{hint}</p>}
    </div>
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
 * Page tabs. `underline` (default): mint bar as wide as its tabs, green underline and count badge on the active tab.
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
    <div role="tablist" className={cn(TAB_LIST, 'mb-5', className)}>
      {tabs.map((tab) => {
        const on = value === tab.id;
        return (
          <button
            key={tab.id}
            type="button"
            role="tab"
            aria-selected={on}
            onClick={() => onChange(tab.id)}
            className={tabClass(on)}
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
