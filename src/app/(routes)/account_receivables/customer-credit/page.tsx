'use client';

import { useState } from 'react';
import type { ColumnDef } from '@tanstack/react-table';
import Button from '@potta/components/button';
import Input from '@potta/components/input';
import Select from '@potta/components/select';
import { DataTable } from '@potta/components/ui/data-table';
import { Can, useCan } from '@/components/auth/can';
import { Switch } from '@/components/shadcn/switch';
import { useCreditSettings, useCustomerCredits, useSaveCreditSettings, useSetCustomerCredit, type CreditSettings, type CustomerCredit } from '@/hooks/use-credit';
import { formatMoney } from '@/lib/money';
import { cn } from '@/lib/utils';
import RootLayout from '../../layout';
import { ErrorState, PageContainer } from '../../_shared/states';

export default function CustomerCreditPage() {
  return (
    <RootLayout>
      <PageContainer>
        <Can resource="Invoice" action="view-all" fallback={<p className="text-sm text-muted-foreground">You do not have permission to see customer credit.</p>}>
          <CustomerCreditView />
        </Can>
      </PageContainer>
    </RootLayout>
  );
}

function CustomerCreditView() {
  const settings = useCreditSettings();
  const credits = useCustomerCredits();
  return (
    <div className="flex flex-col gap-6">
      {settings.data ? <SettingsForm key={JSON.stringify(settings.data)} saved={settings.data} /> : null}
      {credits.error ? <ErrorState error={credits.error} onRetry={() => void credits.refetch()} /> : <CreditTable rows={credits.data ?? []} isLoading={credits.isLoading} />}
    </div>
  );
}

function SettingsForm({ saved }: { saved: CreditSettings }) {
  const { canAccess } = useCan();
  const save = useSaveCreditSettings();
  const [mode, setMode] = useState(saved.mode);
  const [days, setDays] = useState(saved.maxDaysLate?.toString() ?? '');
  const mayChange = canAccess('Invoice', 'approve');
  const maxDaysLate = days.trim() === '' ? null : Math.max(0, Math.round(Number(days)));
  const changed = mode !== saved.mode || maxDaysLate !== saved.maxDaysLate;
  return (
    <form
      className="flex flex-wrap items-end gap-3"
      onSubmit={(e) => {
        e.preventDefault();
        save.mutate({ mode, maxDaysLate });
      }}
    >
      <div className="w-full sm:w-72">
        <Select
          label="When a customer reaches the limit"
          options={[
            { value: 'WARN', label: 'Warn, but allow the sale' },
            { value: 'BLOCK', label: 'Block, unless a manager allows it' },
          ]}
          selectedValue={mode}
          onChange={(v: string) => setMode(v as CreditSettings['mode'])}
          isDisabled={!mayChange}
        />
      </div>
      <div className="w-full sm:w-64">
        <Input
          type="number"
          name="maxDaysLate"
          label="Also when an invoice is late by (days)"
          placeholder="Never"
          value={days}
          min={0}
          onchange={(e) => setDays(e.target.value)}
          disabled={!mayChange}
        />
      </div>
      {mayChange ? <Button text="Save" type="submit" disabled={!changed || save.isPending} isLoading={save.isPending} /> : null}
    </form>
  );
}

function LimitCell({ row }: { row: CustomerCredit }) {
  const save = useSetCustomerCredit();
  const [value, setValue] = useState(row.limit?.toString() ?? '');
  const commit = () => {
    const next = Math.max(0, Number(value) || 0);
    if (next !== (row.limit ?? 0)) save.mutate({ customerId: row.customerId, creditLimit: next });
  };
  return (
    <input
      type="number"
      min={0}
      aria-label={`Credit limit of ${row.name}`}
      placeholder="No limit"
      value={value}
      onChange={(e) => setValue(e.target.value)}
      onBlur={commit}
      onKeyDown={(e) => e.key === 'Enter' && e.currentTarget.blur()}
      className="h-9 w-36 rounded-[2px] border border-input bg-white px-2 text-sm tabular-nums outline-none focus:border-primary"
    />
  );
}

function CreditTable({ rows, isLoading }: { rows: CustomerCredit[]; isLoading: boolean }) {
  const { canAccess } = useCan();
  const setCredit = useSetCustomerCredit();
  const mayChange = canAccess('Invoice', 'approve');
  const columns: ColumnDef<CustomerCredit>[] = [
    { accessorKey: 'name', header: 'Customer' },
    { accessorKey: 'used', header: 'Owes', cell: ({ row }) => <span className="tabular-nums">{formatMoney(row.original.used)}</span> },
    {
      accessorKey: 'limit',
      header: 'Credit limit',
      cell: ({ row: { original: c } }) =>
        mayChange ? <LimitCell key={`${c.customerId}-${c.limit}`} row={c} /> : c.limit === null ? 'No limit' : formatMoney(c.limit),
    },
    {
      id: 'share',
      header: 'Used',
      cell: ({ row: { original: c } }) => {
        if (c.limit === null) return '—';
        const share = Math.round((c.used / c.limit) * 100);
        const tone = share > 100 ? 'bg-destructive' : share >= 80 ? 'bg-amber-500' : 'bg-primary';
        return (
          <span className="flex items-center gap-2">
            <span className="h-1.5 w-20 overflow-hidden rounded-full bg-black/10">
              <span className={cn('block h-full rounded-full', tone)} style={{ width: `${Math.min(100, share)}%` }} />
            </span>
            <span className={cn('tabular-nums', share > 100 && 'text-destructive')}>{share}%</span>
          </span>
        );
      },
    },
    {
      accessorKey: 'daysLate',
      header: 'Late',
      cell: ({ row }) => (row.original.daysLate ? <span className="text-destructive">{row.original.daysLate} days</span> : '—'),
    },
    {
      accessorKey: 'hold',
      header: 'On hold',
      cell: ({ row: { original: c } }) => (
        <Switch
          aria-label={`Put ${c.name} on hold`}
          checked={c.hold}
          disabled={!mayChange || setCredit.isPending}
          onCheckedChange={(hold) => setCredit.mutate({ customerId: c.customerId, hold })}
        />
      ),
    },
  ];
  return (
    <DataTable
      columns={columns}
      data={rows}
      isLoading={isLoading}
      emptyMessage="No customer owes money or has a credit limit. Set a limit on the customer's page."
      storageKey="customer-credit-table"
    />
  );
}
