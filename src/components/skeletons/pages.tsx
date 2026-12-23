'use client';

import type { ReactNode } from 'react';
import { usePathname } from 'next/navigation';
import RootLayout from '@/app/(routes)/layout';
import { PageContainer, STAT_CARD } from '@/app/(routes)/_shared/states';
import { Skeleton, TableSkeleton } from '@/components/ui/loaders';
import { cn } from '@/lib/utils';
import {
  AccountRowsSkeleton,
  ChartSkeleton,
  ChipsSkeleton,
  FieldsSkeleton,
  HintSkeleton,
  ProductTilesSkeleton,
  RowsSkeleton,
  ValueSkeleton,
} from './blocks';

/**
 * Whole pages, shown by the `loading.tsx` files while a page's code is on its way: the first visit,
 * a slow connection, or a link to a page that was not opened yet. The menu is the real one.
 */

const range = (count: number) => Array.from({ length: count }, (_, i) => i);

const Page = ({ children, className }: { children: ReactNode; className?: string }) => (
  <RootLayout>
    <PageContainer className={cn('flex flex-col gap-5', className)}>
      <span role="status" className="sr-only">
        Loading page…
      </span>
      {children}
    </PageContainer>
  </RootLayout>
);

/** Search and filters on the left, actions on the right. */
const Toolbar = ({ filters = 1, actions = 2 }: { filters?: number; actions?: number }) => (
  <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
    <div className="flex flex-1 flex-wrap gap-3">
      <Skeleton className="h-9 w-full max-w-sm" />
      {range(filters).map((i) => (
        <Skeleton key={i} className="h-9 w-36" />
      ))}
    </div>
    <div className="flex justify-end gap-3">
      {range(actions).map((i) => (
        <Skeleton key={i} className={cn('h-9', i === actions - 1 ? 'w-32 bg-primary/25' : 'w-20')} />
      ))}
    </div>
  </div>
);

const StatCards = ({ count = 4, className }: { count?: number; className?: string }) => (
  <div className={cn('grid grid-cols-2 gap-3 sm:gap-4 xl:grid-cols-4', className)}>
    {range(count).map((i) => (
      <div key={i} className={STAT_CARD}>
        <Skeleton className="h-3.5 w-24 max-w-full" />
        <div className="space-y-2">
          <ValueSkeleton />
          <HintSkeleton />
        </div>
      </div>
    ))}
  </div>
);

/** Blue strip with the period buttons and the main figures. */
const OverviewBanner = ({ figures = 4 }: { figures?: number }) => (
  <div className="-mx-5 -mt-5 flex min-h-[280px] flex-col justify-between bg-[#E6F4FF] px-6 py-10 md:-mx-6 md:-mt-6 md:px-8 md:py-11">
    <div className="space-y-4">
      <Skeleton className="h-6 w-44" />
      <div className="flex flex-wrap gap-2">
        {range(5).map((i) => (
          <Skeleton key={i} className={cn('h-[26px] rounded-full', i ? 'w-20 bg-white' : 'w-16 bg-primary/25')} />
        ))}
      </div>
    </div>
    <div className={cn('grid gap-6 pt-3', figures > 2 ? 'grid-cols-2 lg:grid-cols-4' : 'grid-cols-1 sm:grid-cols-2')}>
      {range(figures).map((i) => (
        <div key={i} className="space-y-2.5">
          <span className="flex items-center gap-2">
            <Skeleton className="h-4 w-24" />
            <Skeleton className="h-4 w-14 rounded-full" />
          </span>
          <Skeleton className="h-7 w-36 max-w-full" />
        </div>
      ))}
    </div>
  </div>
);

const PanelTitle = () => (
  <div className="border-b border-black/[0.06] px-4 py-3.5">
    <Skeleton className="h-3.5 w-36" />
  </div>
);

type ListShape = { banner?: number; filters?: number; kinds?: string[] };

/** Figures, toolbar and table, for a list that waits inside its own page. */
export const ListSkeleton = ({ banner = 0, filters, kinds }: ListShape) => (
  <div aria-busy="true" className="flex flex-col gap-5">
    {banner ? <OverviewBanner figures={banner} /> : null}
    <Toolbar filters={filters} />
    <TableSkeleton rows={10} kinds={kinds ?? ['code', 'name', 'date', 'money', 'badge']} />
  </div>
);

export const ListPageSkeleton = (shape: ListShape) => (
  <Page>
    <ListSkeleton {...shape} />
  </Page>
);

const PARTY = { banner: 2, kinds: ['name', 'phone', 'email', 'short', 'badge'] };
export const PartyListSkeleton = () => <ListSkeleton {...PARTY} />;

const HomePageSkeleton = () => (
  <Page>
    <div className="flex h-9 w-fit items-center gap-6 rounded-md bg-brand-subtle px-4">
      {range(3).map((i) => (
        <Skeleton key={i} className="h-3.5 w-20" />
      ))}
    </div>
    <div className="flex flex-wrap gap-2">
      {range(4).map((i) => (
        <Skeleton key={i} className={cn('h-8 w-20 rounded-full', i === 2 && 'bg-primary/25')} />
      ))}
      <Skeleton className="h-9 w-48" />
      <Skeleton className="h-9 w-36" />
    </div>
    <StatCards count={8} />
    <div className="dashboard-panel p-4">
      <Skeleton className="mb-4 h-3.5 w-48" />
      <ChartSkeleton kind="lines" legend={3} />
    </div>
  </Page>
);

const AccountsPageSkeleton = () => (
  <Page>
    <div className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-5">
      {range(5).map((i) => (
        <div key={i} className={STAT_CARD}>
          <Skeleton className="h-3.5 w-16" />
          <ValueSkeleton />
        </div>
      ))}
    </div>
    <Toolbar filters={0} actions={4} />
    <div className="overflow-hidden rounded-[2px] border border-[#EEEEEE]">
      <div className="h-12 bg-table-head" />
      <table className="w-full table-fixed">
        <tbody>
          <AccountRowsSkeleton />
        </tbody>
      </table>
    </div>
  </Page>
);

const PaymentsPageSkeleton = () => (
  <Page>
    <OverviewBanner />
    <div className="dashboard-panel p-4">
      <Skeleton className="mb-4 h-3.5 w-36" />
      <ChartSkeleton />
    </div>
    <div className="grid gap-4 lg:grid-cols-2">
      {range(2).map((i) => (
        <div key={i} className="dashboard-panel p-0">
          <PanelTitle />
          <RowsSkeleton sub badge={i === 1} />
        </div>
      ))}
    </div>
  </Page>
);

export const ReportsSkeleton = () => (
  <PageContainer className="flex flex-col gap-5">
    <div className="space-y-2">
      <Skeleton className="h-5 w-32" />
      <Skeleton className="h-3.5 w-72 max-w-full" />
    </div>
    <Toolbar filters={1} actions={1} />
    {range(3).map((group) => (
      <div key={group} className="space-y-4 border-t border-black/[0.06] pt-5">
        <Skeleton className="h-4 w-40" />
        <div className="grid gap-x-10 gap-y-4 md:grid-cols-2">
          {range(6).map((i) => (
            <span key={i} className="flex justify-between">
              <Skeleton className={cn('h-3.5', ['w-40', 'w-52', 'w-32'][i % 3])} />
              <Skeleton className="size-4" />
            </span>
          ))}
        </div>
      </div>
    ))}
  </PageContainer>
);

const ReportsPageSkeleton = () => (
  <RootLayout>
    <ReportsSkeleton />
  </RootLayout>
);

/** The body of a report: letterhead, title, totals and rows. Also used inside the report page. */
export const ReportSheetSkeleton = () => (
  <div aria-busy="true" className="space-y-4 rounded-[2px] border border-black/[0.08] bg-white p-4">
    <div className="space-y-4 border-b border-black/[0.08] pb-4">
      <div className="flex items-center gap-3">
        <Skeleton className="size-12" />
        <div className="space-y-2">
          <Skeleton className="h-3.5 w-36" />
          <Skeleton className="h-3 w-48" />
        </div>
      </div>
      <div className="space-y-2">
        <Skeleton className="h-4 w-52" />
        <Skeleton className="h-3 w-40" />
      </div>
    </div>
    <div className="flex flex-wrap gap-6">
      {range(3).map((i) => (
        <span key={i} className="flex gap-2">
          <Skeleton className="h-3.5 w-14" />
          <Skeleton className="h-3.5 w-20" />
        </span>
      ))}
    </div>
    <TableSkeleton rows={10} kinds={['date', 'code', 'name', 'money', 'money', 'money']} />
  </div>
);

export const ReportPageSkeleton = () => (
  <Page>
    <Toolbar filters={1} actions={1} />
    <ReportSheetSkeleton />
  </Page>
);

const TillPageSkeleton = () => (
  <RootLayout>
    <div role="status" aria-busy="true" className="flex h-full">
      <div className="flex min-w-0 flex-1 flex-col gap-2.5 bg-[#F5F5F5] p-2.5">
        <div className="flex gap-2.5">
          <Skeleton className="h-10 flex-1 bg-white" />
          <Skeleton className="h-10 flex-1 bg-white" />
        </div>
        <div className="flex overflow-hidden p-1.5">
          <ChipsSkeleton />
        </div>
        <div className="min-h-0 flex-1 overflow-hidden">
          <ProductTilesSkeleton />
        </div>
      </div>
      <div className="hidden w-[400px] shrink-0 flex-col justify-between bg-white p-3 lg:flex">
        <RowsSkeleton rows={4} sub className="px-1" />
        <div className="space-y-4">
          {range(4).map((i) => (
            <span key={i} className="flex justify-between">
              <Skeleton className="h-4 w-20" />
              <Skeleton className="h-4 w-16" />
            </span>
          ))}
          <div className="grid grid-cols-4 gap-1">
            {range(4).map((i) => (
              <Skeleton key={i} className={cn('h-14', !i && 'bg-primary/25')} />
            ))}
          </div>
        </div>
      </div>
      <span className="sr-only">Loading till…</span>
    </div>
  </RootLayout>
);

const BankAccountsPageSkeleton = () => (
  <Page>
    <Toolbar />
    <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
      {range(8).map((i) => (
        <div key={i} className="dashboard-panel space-y-5 p-5">
          <span className="flex justify-between">
            <Skeleton className="h-4 w-28" />
            <Skeleton className="h-5 w-16 rounded-full" />
          </span>
          <FieldsSkeleton fields={2} columns={1} />
          <Skeleton className="ml-auto h-8 w-28" />
        </div>
      ))}
    </div>
  </Page>
);

const DashboardsPageSkeleton = () => (
  <Page>
    <Toolbar filters={0} />
    <div className="rounded-[2px] border border-black/[0.08]">
      <RowsSkeleton rows={6} sub badge />
    </div>
  </Page>
);

/** One dashboard: figures, then charts and lists. */
export const DashboardSkeleton = () => (
  <div className="flex flex-col gap-4" aria-busy="true">
    <StatCards />
    <div className="grid gap-4 lg:grid-cols-2">
      <div className="dashboard-panel p-4">
        <Skeleton className="mb-4 h-3.5 w-32" />
        <ChartSkeleton />
      </div>
      <div className="dashboard-panel p-0">
        <PanelTitle />
        <RowsSkeleton rows={6} />
      </div>
    </div>
  </div>
);

export const DashboardPageSkeleton = () => (
  <Page>
    <div className="flex items-center justify-between gap-4">
      <Skeleton className="h-7 w-56" />
      <Skeleton className="h-9 w-28" />
    </div>
    <DashboardSkeleton />
  </Page>
);

const SettingsPageSkeleton = () => (
  <Page>
    <div className="mx-auto w-full max-w-5xl space-y-6">
      <Skeleton className="h-3.5 w-2/3" />
      <div className="dashboard-panel space-y-5 p-6">
        <Skeleton className="h-4 w-24" />
        <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
          {range(4).map((i) => (
            <Skeleton key={i} className="h-28" />
          ))}
        </div>
        <FieldsSkeleton fields={2} />
      </div>
      <div className="grid gap-3 sm:grid-cols-2">
        {range(4).map((i) => (
          <Skeleton key={i} className="h-56" />
        ))}
      </div>
    </div>
  </Page>
);

const Card = ({ children }: { children: ReactNode }) => (
  <div className="space-y-5 rounded-[2px] border border-black/[0.08] bg-white px-4 py-5 md:px-6 md:py-6">{children}</div>
);

const InputSkeletons = ({ fields, className }: { fields: number; className?: string }) => (
  <div className={cn('grid gap-x-6 gap-y-5 sm:grid-cols-2', className)}>
    {range(fields).map((i) => (
      <div key={i} className="space-y-2.5">
        <Skeleton className="h-3.5 w-24" />
        <Skeleton className="h-10 w-full" />
      </div>
    ))}
  </div>
);

/** The cards of a new invoice, bill or order, without its top bar. */
export const DocumentFormSkeleton = () => (
  <div role="status" aria-busy="true" className="flex h-full min-h-0 flex-1 flex-col bg-white">
    <div className="min-h-0 flex-1 overflow-hidden">
      <div className="mx-auto flex w-full max-w-6xl flex-col gap-3 px-3 py-4 sm:px-5 md:px-8 md:py-6 lg:px-10">
        <Card>
          <div className="flex flex-wrap items-start justify-between gap-6">
            <InputSkeletons fields={2} className="min-w-0 flex-1" />
            <div className="flex flex-col items-end gap-2">
              <Skeleton className="h-3 w-20" />
              <Skeleton className="h-9 w-40" />
            </div>
          </div>
        </Card>
        <Card>
          <Skeleton className="h-4 w-28" />
          <InputSkeletons fields={4} className="lg:grid-cols-4" />
        </Card>
        <Card>
          <Skeleton className="h-4 w-24" />
          <div className="grid gap-4 md:grid-cols-2">
            <Skeleton className="h-20" />
            <Skeleton className="h-20" />
          </div>
        </Card>
        <Card>
          <Skeleton className="h-4 w-40" />
          {range(2).map((i) => (
            <div key={i} className="grid gap-3 border border-black/[0.08] p-4 sm:grid-cols-12">
              <Skeleton className="h-11 sm:col-span-5" />
              <Skeleton className="h-11 sm:col-span-2" />
              <Skeleton className="h-11 sm:col-span-2" />
              <Skeleton className="h-11 sm:col-span-2" />
              <Skeleton className="ml-auto mt-3 h-4 w-12 sm:col-span-1" />
            </div>
          ))}
        </Card>
      </div>
    </div>
    <div className="flex shrink-0 items-center justify-between bg-primary px-4 py-3 md:px-6">
      <Skeleton className="h-10 w-20 bg-white/20" />
      <span className="flex gap-2">
        <Skeleton className="h-10 w-20 bg-white/70" />
        <Skeleton className="h-10 w-32 bg-white/20" />
      </span>
    </div>
    <span className="sr-only">Loading form…</span>
  </div>
);

/** A new document fills the screen, without the menu. */
export const DocumentFormPageSkeleton = () => (
  <div className="fixed inset-0 z-[100] flex flex-col bg-white">
    <div className="flex h-16 shrink-0 items-center justify-between border-b border-black/10 px-3 sm:px-6">
      <span className="flex items-center gap-4">
        <Skeleton className="h-7 w-14" />
        <Skeleton className="h-5 w-36" />
      </span>
      <span className="flex items-center gap-3">
        <Skeleton className="h-9 w-24" />
        <Skeleton className="h-9 w-32 max-sm:w-9" />
        <Skeleton className="size-5" />
      </span>
    </div>
    <DocumentFormSkeleton />
  </div>
);

/** Shape of each page, by address. The first match wins. */
const SHAPES: Array<[RegExp, () => ReactNode]> = [
  // Outside the app: it has no menu.
  [/^\/vendor-portal/, () => <DocumentFormSkeleton />],
  [/\/new$/, () => <DocumentFormPageSkeleton />],
  [/^\/home/, () => <HomePageSkeleton />],
  [/^\/accounting$/, () => <AccountsPageSkeleton />],
  [/^\/(accounting\/)?reports$/, () => <ReportsPageSkeleton />],
  [/^\/reports\//, () => <ReportPageSkeleton />],
  [/^\/account_(receivables|payables)\/payments/, () => <PaymentsPageSkeleton />],
  [/^\/(account_receivables|account_payables)\/(contacts|customers|vendors)|^\/(contacts|customers|vendors)/, () => <ListPageSkeleton {...PARTY} />],
  [/^\/account_(receivables|payables)|^\/pos\/sales|^\/inventory\/(receipts|shipments)/, () => <ListPageSkeleton banner={4} />],
  [/^\/pos$/, () => <TillPageSkeleton />],
  [/^\/treasury/, () => <BankAccountsPageSkeleton />],
  [/^\/dashboards/, () => <DashboardsPageSkeleton />],
  [/^\/settings(\/document-appearance)?$/, () => <SettingsPageSkeleton />],
  [/^\/notifications/, () => <ListPageSkeleton filters={0} kinds={['text', 'date']} />],
  [/^\/inventory$|^\/pos\/inventory/, () => <ListPageSkeleton filters={2} kinds={['name', 'code', 'short', 'money', 'money', 'number']} />],
];

/** Used by every section's `loading.tsx`: draws the page that is being opened. */
export function RouteSkeleton() {
  const pathname = usePathname();
  const shape = SHAPES.find(([pattern]) => pattern.test(pathname));
  return shape ? shape[1]() : <ListPageSkeleton />;
}
