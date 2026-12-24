'use client';

import { useState, type FormEvent } from 'react';
import { useQuery } from '@tanstack/react-query';
import type { ColumnDef } from '@tanstack/react-table';
import { ArrowCounterClockwise, Plus } from '@phosphor-icons/react';
import Button from '@potta/components/button';
import Input from '@potta/components/input';
import SearchSelect, { type Option } from '@potta/components/search-select';
import { DataTable } from '@potta/components/ui/data-table';
import { DatePicker } from '@potta/components/ui/date-picker';
import { Sheet, SheetContent, SheetHeader, SheetTitle } from '@potta/components/ui/sheet';
import { Can, useCan } from '@/components/auth/can';
import { RowActionMenu } from '@/components/row-action-menu';
import { useServerPagination } from '@/hooks/use-server-pagination';
import { useCreateDeposit, useDeposits, useRefundDeposit, type Deposit, type DepositSide } from '@/hooks/use-settlements';
import { loadBooksEntityOptions } from '@/lib/books-entities';
import { accountLabel, cashAccounts, useChartAccounts } from '@/lib/chart-accounts';
import { formatMoney } from '@/lib/money';
import RootLayout from '@/app/(routes)/layout';
import { formatDate, today } from '@/app/(routes)/_shared/format';
import { ErrorState, PageContainer, StatusBadge, Tabs } from '@/app/(routes)/_shared/states';

const WORDS = {
  CUSTOMER: { party: 'Customer', action: 'New deposit', help: 'Money a customer pays before the invoice. It is not a sale yet: use it on an invoice later, or give it back.', to: 'Received in' },
  SUPPLIER: { party: 'Supplier', action: 'New deposit', help: 'Money you pay a supplier before the bill. It is not a cost yet: use it on a bill later.', to: 'Paid from' },
} as const;

export function DepositsPage({ side }: { side: DepositSide }) {
  const supplier = side === 'SUPPLIER';
  return (
    <RootLayout>
      <PageContainer>
        <Can
          resource={supplier ? 'Bill' : 'Invoice'}
          action={supplier ? 'view' : 'view-all'}
          fallback={<p className="text-sm text-muted-foreground">You do not have permission to see deposits.</p>}
        >
          <Deposits side={side} />
        </Can>
      </PageContainer>
    </RootLayout>
  );
}

function Deposits({ side }: { side: DepositSide }) {
  const words = WORDS[side];
  const { canAccess } = useCan();
  const [resource, change] = side === 'SUPPLIER' ? ['Bill', 'pay'] : ['Invoice', 'update'];
  const [view, setView] = useState<'unused' | 'all'>('unused');
  const { page, limit, tableProps } = useServerPagination({ pageSize: 20, resetOn: [view] });
  const { data, isLoading, error, refetch } = useDeposits({ side, page, limit, ...(view === 'unused' ? { unused: 'true' as const } : {}) });
  const [adding, setAdding] = useState(false);
  const [refunding, setRefunding] = useState<Deposit | null>(null);
  const rows = data?.data ?? [];

  const columns: ColumnDef<Deposit>[] = [
    { accessorKey: 'depositDate', header: 'Date', cell: ({ row }) => formatDate(row.original.depositDate) },
    { accessorKey: 'number', header: 'Number' },
    { id: 'party', header: words.party, cell: ({ row }) => row.original.party?.name ?? '—' },
    { accessorKey: 'amount', header: 'Amount', cell: ({ row }) => <span className="tabular-nums">{formatMoney(row.original.amount)}</span> },
    { accessorKey: 'used', header: 'Used', cell: ({ row }) => <span className="tabular-nums">{Number(row.original.used) ? formatMoney(row.original.used) : '—'}</span> },
    { accessorKey: 'refunded', header: 'Given back', cell: ({ row }) => <span className="tabular-nums">{Number(row.original.refunded) ? formatMoney(row.original.refunded) : '—'}</span> },
    {
      accessorKey: 'left',
      header: 'Left',
      cell: ({ row }) => (row.original.left ? <span className="font-medium tabular-nums">{formatMoney(row.original.left)}</span> : <StatusBadge>Finished</StatusBadge>),
    },
    { accessorKey: 'reference', header: 'Reference', cell: ({ row }) => row.original.reference || '—' },
    {
      id: 'actions',
      enableHiding: false,
      header: '',
      cell: ({ row }) => (
        <RowActionMenu
          label="Deposit actions"
          items={
            row.original.left > 0 && canAccess(resource, 'approve')
              ? [{ label: side === 'SUPPLIER' ? 'Supplier gave it back' : 'Give back', icon: <ArrowCounterClockwise className="mr-2 h-4 w-4" />, onSelect: () => setRefunding(row.original) }]
              : []
          }
        />
      ),
    },
  ];

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Tabs
          variant="pills"
          tabs={[
            { id: 'unused', label: 'Not used yet' },
            { id: 'all', label: 'All' },
          ]}
          value={view}
          onChange={setView}
        />
        <Can resource={resource} action={change}>
          <Button text={words.action} type="button" icon={<Plus className="h-4 w-4" />} onClick={() => setAdding(true)} />
        </Can>
      </div>
      <p className="text-sm text-muted-foreground">
        {words.help}
        {data?.unused ? (
          <>
            {' '}
            Not used yet: <span className="font-medium tabular-nums text-foreground">{formatMoney(data.unused)}</span>
          </>
        ) : null}
      </p>
      {error ? (
        <ErrorState error={error} onRetry={() => void refetch()} />
      ) : (
        <DataTable
          columns={columns}
          data={rows}
          isLoading={isLoading}
          emptyMessage={view === 'unused' ? 'No unused deposits' : 'No deposits yet'}
          pageSizeOptions={[20, 50, 100]}
          {...tableProps(data?.meta, rows.length)}
          storageKey={`deposits-${side}-table`}
        />
      )}
      <Side title={words.action} open={adding} onClose={() => setAdding(false)}>
        <DepositForm side={side} onClose={() => setAdding(false)} />
      </Side>
      <Side title={`Give back ${refunding?.number ?? ''}`} open={!!refunding} onClose={() => setRefunding(null)}>
        {refunding ? <RefundForm deposit={refunding} onClose={() => setRefunding(null)} /> : null}
      </Side>
    </div>
  );
}

function Side({ title, open, onClose, children }: { title: string; open: boolean; onClose: () => void; children: React.ReactNode }) {
  return (
    <Sheet open={open} onOpenChange={(next) => !next && onClose()}>
      <SheetContent side="right" className="w-full overflow-y-auto rounded-none sm:max-w-lg">
        <SheetHeader>
          <SheetTitle>{title}</SheetTitle>
        </SheetHeader>
        {open ? children : null}
      </SheetContent>
    </Sheet>
  );
}

const useCashOptions = (): Option[] => {
  const { data = [] } = useChartAccounts();
  return cashAccounts(data)
    .filter((a) => a.code.length >= 3)
    .map((a) => ({ value: a.uuid, label: accountLabel(a) }));
};

function DepositForm({ side, onClose }: { side: DepositSide; onClose: () => void }) {
  const words = WORDS[side];
  const [requestKey] = useState(() => crypto.randomUUID());
  const entity = side === 'SUPPLIER' ? 'vendor' : 'customer';
  const { data: parties = [], isLoading } = useQuery({ queryKey: ['books-entity-options', entity], queryFn: () => loadBooksEntityOptions(entity) });
  const accounts = useCashOptions();
  const create = useCreateDeposit();
  const [partyId, setPartyId] = useState('');
  const [accountId, setAccountId] = useState('');
  const [amount, setAmount] = useState('');
  const [date, setDate] = useState(today());
  const [reference, setReference] = useState('');
  const [tried, setTried] = useState(false);

  const submit = (e: FormEvent) => {
    e.preventDefault();
    setTried(true);
    if (!partyId || !accountId || !(Number(amount) > 0) || !date) return;
    create.mutate(
      { side, partyId, cashAccountId: accountId, amount: Number(amount), depositDate: date, reference: reference.trim() || undefined, requestKey },
      { onSuccess: onClose },
    );
  };
  return (
    <form onSubmit={submit} className="mt-6 space-y-4" noValidate>
      <SearchSelect
        label={words.party}
        required
        options={parties}
        value={parties.find((o) => o.value === partyId)}
        onChange={(o) => setPartyId(String(o?.value ?? ''))}
        placeholder={isLoading ? 'Loading…' : `Choose a ${words.party.toLowerCase()}`}
        error={tried && !partyId ? `Choose a ${words.party.toLowerCase()}` : undefined}
      />
      <Input
        type="number"
        name="amount"
        label="Amount (FCFA)"
        required
        value={amount}
        onchange={(e) => setAmount(e.target.value)}
        errors={tried && !(Number(amount) > 0) ? { message: 'Enter an amount' } : undefined}
        outlined
      />
      <SearchSelect
        label={words.to}
        required
        options={accounts}
        value={accounts.find((o) => o.value === accountId)}
        onChange={(o) => setAccountId(String(o?.value ?? ''))}
        placeholder="Choose a cash or bank account"
        error={tried && !accountId ? 'Choose an account' : undefined}
      />
      <DatePicker label="Date" id="depositDate" value={date} onChange={(v) => setDate(v ?? '')} required outlined />
      <Input type="text" name="reference" label="Reference" placeholder="Mobile money or slip number" value={reference} onchange={(e) => setReference(e.target.value)} outlined />
      <div className="flex justify-end gap-2 pt-4">
        <Button text="Cancel" type="button" theme="gray" color onClick={onClose} />
        <Button text="Save deposit" type="submit" isLoading={create.isPending} disabled={create.isPending} />
      </div>
    </form>
  );
}

function RefundForm({ deposit, onClose }: { deposit: Deposit; onClose: () => void }) {
  const refund = useRefundDeposit();
  const accounts = useCashOptions();
  const [amount, setAmount] = useState(String(deposit.left));
  const [accountId, setAccountId] = useState('');
  const [tried, setTried] = useState(false);
  const wrong = !(Number(amount) > 0) ? 'Enter an amount' : Number(amount) > deposit.left ? `Only ${formatMoney(deposit.left)} is left` : null;
  const submit = (e: FormEvent) => {
    e.preventDefault();
    setTried(true);
    if (wrong || !accountId) return;
    refund.mutate({ id: deposit.uuid, amount: Number(amount), cashAccountId: accountId, refundDate: today() }, { onSuccess: onClose });
  };
  return (
    <form onSubmit={submit} className="mt-6 space-y-4" noValidate>
      <Input type="number" name="amount" label="Amount (FCFA)" required value={amount} onchange={(e) => setAmount(e.target.value)} errors={tried && wrong ? { message: wrong } : undefined} outlined />
      <SearchSelect
        label={deposit.side === 'SUPPLIER' ? 'Received in' : 'Paid from'}
        required
        options={accounts}
        value={accounts.find((o) => o.value === accountId)}
        onChange={(o) => setAccountId(String(o?.value ?? ''))}
        placeholder="Choose a cash or bank account"
        error={tried && !accountId ? 'Choose an account' : undefined}
      />
      <div className="flex justify-end gap-2 pt-4">
        <Button text="Cancel" type="button" theme="gray" color onClick={onClose} />
        <Button text="Save" type="submit" isLoading={refund.isPending} disabled={refund.isPending} />
      </div>
    </form>
  );
}
