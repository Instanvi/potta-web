'use client';
import { useEffect, useRef, useState, useSyncExternalStore } from 'react';
import { ColumnDef } from '@tanstack/react-table';
import { Pencil, Plus, Trash2 } from 'lucide-react';
import { DataTable } from '@potta/components/ui/data-table';
import { useServerPagination } from '@/hooks/use-server-pagination';
import Button from '@potta/components/button';
import Input from '@potta/components/input';
import { DateRangePicker, parseDateValue } from '@potta/components/ui/date-picker';
import SearchSelect, { type Option } from '@potta/components/search-select';
import Select from '@potta/components/select';
import { Can, useCan } from '@/components/auth/can';
import ConfirmModal from '../../../_shared/ConfirmModal';
import { formatAmount, formatDate, startOfMonth, today } from '../../../_shared/format';
import { ErrorState, StatCard, StatusBadge, Tabs } from '../../../_shared/states';
import { ExportButton } from '@/components/export-button';
import { ListActionsMenu } from '@/components/list-actions-menu';
import { RowActionMenu } from '@/components/row-action-menu';
import { useCashAccounts, useCashbookDays, useCashbookEntries, useDeleteCashbookEntry } from '../hooks';
import { CashbookCurrency, CashbookDirection, CashbookEntry, CashbookFilter } from '../utils/types';
import { CashbookCalendar, monthRange } from './CashbookCalendar';
import CashbookEntrySheet from './CashbookEntrySheet';
import TransferList from './TransferList';
import { formatMoney } from '@/lib/money';
import { accountLabel } from '@/lib/chart-accounts';
import { ValueSkeleton } from '@/components/skeletons/blocks';

type CashbookView = 'list' | 'calendar' | 'transfers';
const VIEWS: CashbookView[] = ['list', 'calendar', 'transfers'];
const VIEW_KEY = 'potta.cashbook.view';
const viewListeners = new Set<() => void>();

/** The list until the user picks another view; the choice is remembered. */
function useCashbookView() {
  const view = useSyncExternalStore<CashbookView>(
    (tell) => {
      viewListeners.add(tell);
      return () => void viewListeners.delete(tell);
    },
    () => VIEWS.find((v) => v === localStorage.getItem(VIEW_KEY)) ?? 'list',
    () => 'list',
  );
  const setView = (next: CashbookView) => {
    localStorage.setItem(VIEW_KEY, next);
    viewListeners.forEach((tell) => tell());
  };
  return [view, setView] as const;
}

/** The cashbook: its entries as a list or a calendar, and the transfers between own accounts. */
export default function Cashbook() {
  const [view, setView] = useCashbookView();
  return (
    <div className="flex flex-col gap-4">
      <Tabs<CashbookView>
        className="mb-0"
        tabs={[
          { id: 'list', label: 'List' },
          { id: 'calendar', label: 'Calendar' },
          { id: 'transfers', label: 'Transfers' },
        ]}
        value={view}
        onChange={setView}
      />
      {view === 'transfers' ? <TransferList /> : <CashbookEntries view={view} />}
    </div>
  );
}

function CashbookEntries({ view }: { view: 'list' | 'calendar' }) {
  const { canAccess } = useCan();
  const calendar = view === 'calendar';
  const [month, setMonth] = useState(() => today().slice(0, 7));
  const [day, setDay] = useState<string | null>(null);
  const dayEntries = useRef<HTMLDivElement>(null);
  // The entries of a day open under the calendar, often below the screen.
  useEffect(() => {
    if (day) dayEntries.current?.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
  }, [day]);
  const [chosenCurrency, setCurrency] = useState<CashbookCurrency | null>(null);
  const [startDate, setStartDate] = useState(startOfMonth());
  const [endDate, setEndDate] = useState(() => monthRange(today().slice(0, 7)).to);
  const [direction, setDirection] = useState<'' | CashbookDirection>('');
  const [cashAccountId, setCashAccountId] = useState('');
  const [reference, setReference] = useState('');

  const [review, setReview] = useState(false);
  const { page, limit, tableProps } = useServerPagination({
    pageSize: 20,
    resetOn: [view, day, month, startDate, endDate, direction, cashAccountId, reference, review],
  });

  const common = {
    direction: direction || undefined,
    cashAccountId: cashAccountId || undefined,
    reference: reference.trim() || undefined,
  };
  const between = (from: string, to: string) => ({
    startDate: from || undefined,
    endDate: to ? `${to}T23:59:59.999Z` : undefined,
  });
  // The calendar covers its month, or the day chosen in it. The list covers the period picked above it.
  const selectedDay = calendar ? day : startDate && startDate === endDate ? startDate : null;
  const { from: monthStart, to: monthEnd } = monthRange(month);
  const [from, to] = !calendar ? [startDate, endDate] : day ? [day, day] : [monthStart, monthEnd];
  const toReview = useCashbookEntries({ toReview: 'true', limit: 1 }).data?.meta.totalItems ?? 0;
  const reviewing = review && toReview > 0;
  const period: CashbookFilter = { ...between(from, to), ...common };
  const filter: CashbookFilter = { page, limit, sortBy: 'transactionDate:DESC', ...(reviewing ? { toReview: 'true' } : period) };
  const showMonth = (next: string) => {
    setMonth(next);
    setDay(null);
    // The list then opens on the same month.
    const range = monthRange(next);
    setStartDate(range.from);
    setEndDate(range.to);
  };
  const { data, isLoading, error, refetch } = useCashbookEntries(filter);
  const { data: cashAccounts = [] } = useCashAccounts();
  const accountOptions: Option[] = cashAccounts.map((a) => ({ value: a.uuid, label: accountLabel(a) }));
  const deleteMutation = useDeleteCashbookEntry();

  const [sheetOpen, setSheetOpen] = useState(false);
  const [newDay, setNewDay] = useState<string>();
  const [editing, setEditing] = useState<CashbookEntry | null>(null);
  const [toDelete, setToDelete] = useState<CashbookEntry | null>(null);

  const rows = data?.data ?? [];
  // Over the whole period, not only the page of the table that is open.
  const periodDays = useCashbookDays(period);
  const monthDays = useCashbookDays({ ...between(monthStart, monthEnd), ...common }, calendar);
  const currencies = [...new Set([...(periodDays.data ?? []), ...(monthDays.data ?? [])].map((d) => d.currency))].sort();
  const currency = chosenCurrency && currencies.includes(chosenCurrency) ? chosenCurrency : currencies.includes('XAF') ? 'XAF' : (currencies[0] ?? 'XAF');
  const totals = (periodDays.data ?? [])
    .filter((d) => d.currency === currency)
    .reduce((sum, d) => ({ in: sum.in + d.moneyIn, out: sum.out + d.moneyOut, count: sum.count + d.count }), { in: 0, out: 0, count: 0 });
  const calendarDays = (monthDays.data ?? []).filter((d) => d.currency === currency);

  const openNew = (on?: string) => {
    setEditing(null);
    setNewDay(on);
    setSheetOpen(true);
  };

  const columns: ColumnDef<CashbookEntry>[] = [
    {
      accessorKey: 'transactionDate',
      header: 'Date',
      cell: ({ row }) => formatDate(row.original.transactionDate),
    },
    {
      accessorKey: 'direction',
      header: 'Direction',
      cell: ({ row }) => (
        <StatusBadge tone={row.original.direction === 'IN' ? 'success' : 'warning'}>
          {row.original.direction === 'IN' ? 'In' : 'Out'}
        </StatusBadge>
      ),
    },
    { accessorKey: 'entryType', header: 'Type' },
    {
      id: 'account',
      header: 'Account',
      cell: ({ row }) =>
        row.original.cashAccount
          ? `${row.original.cashAccount.code} · ${row.original.cashAccount.name}`
          : '—',
    },
    {
      accessorKey: 'counterparty',
      header: 'Counterparty',
      cell: ({ row }) => row.original.counterparty || '—',
    },
    {
      accessorKey: 'narration',
      header: 'Narration',
      cell: ({ row }) => (
        <span className="line-clamp-1 max-w-[240px]">{row.original.narration || '—'}</span>
      ),
    },
    {
      accessorKey: 'reference',
      header: 'Reference',
      cell: ({ row }) => row.original.reference || '—',
    },
    {
      accessorKey: 'amount',
      header: 'Amount',
      cell: ({ row }) => (
        <span className={`tabular-nums ${row.original.direction === 'IN' ? 'text-success' : 'text-destructive'}`}>
          {row.original.direction === 'IN' ? '+' : '−'}
          {formatAmount(row.original.amount, row.original.currency)}
          {row.original.currency !== 'XAF' && row.original.baseAmount != null ? (
            <span className="block text-xs text-muted-foreground">{formatMoney(row.original.baseAmount)}</span>
          ) : null}
        </span>
      ),
    },
    {
      id: 'actions',
      enableHiding: false,
      header: '',
      cell: ({ row }) => (
        <RowActionMenu
          label="Cashbook actions"
          items={[
            ...(canAccess('Cashbook', 'update')
              ? [{
                  label: 'Edit',
                  icon: <Pencil className="mr-2 h-4 w-4" />,
                  onSelect: () => {
                    setEditing(row.original);
                    setSheetOpen(true);
                  },
                }]
              : []),
            ...(canAccess('Cashbook', 'remove')
              ? [{
                  label: 'Delete',
                  icon: <Trash2 className="mr-2 h-4 w-4" />,
                  destructive: true,
                  onSelect: () => setToDelete(row.original),
                }]
              : []),
          ]}
        />
      ),
    },
  ];

  return (
    <>
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div className="grid w-full grid-cols-2 items-end gap-3 sm:flex sm:w-auto sm:flex-wrap">
          {calendar ? null : (
            <DateRangePicker
              id="cashbookPeriod"
              label="Period"
              className="col-span-2 w-full sm:w-72"
              clearable
              value={{ from: startDate, to: endDate }}
              onChange={(range) => {
                setStartDate(range.from ?? '');
                setEndDate(range.to ?? '');
                setDay(null);
                if (range.from) setMonth(range.from.slice(0, 7));
              }}
            />
          )}
          <div className="min-w-0 sm:w-40">
            <Select
              label="Direction"
              options={[
                { value: '', label: 'All' },
                { value: 'IN', label: 'Money in' },
                { value: 'OUT', label: 'Money out' },
              ]}
              selectedValue={direction}
              onChange={(v: '' | CashbookDirection) => setDirection(v)}
              bg="bg-white"
            />
          </div>
          <div className="min-w-0 sm:w-56">
            <SearchSelect
              label="Account"
              options={accountOptions}
              value={accountOptions.find((o) => o.value === cashAccountId)}
              placeholder="All accounts"
              onChange={(o) => setCashAccountId(String(o?.value ?? ''))}
            />
          </div>
          <div className="col-span-2 sm:w-44">
            <Input
              type="text"
              name="reference"
              label="Reference"
              placeholder="Exact reference"
              value={reference}
              onchange={(e) => setReference(e.target.value)}
            />
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-3">
          <ListActionsMenu>
          <ExportButton
            asItem
            filename="cashbook"
            rows={rows}
            columns={[
              {
                key: 'transactionDate',
                header: 'Date',
                value: (row) => formatDate(row.transactionDate),
              },
              {
                key: 'direction',
                header: 'Direction',
                value: (row) => (row.direction === 'IN' ? 'In' : 'Out'),
              },
              { key: 'entryType', header: 'Type' },
              {
                key: 'account',
                header: 'Account',
                value: (row) =>
                  row.cashAccount
                    ? `${row.cashAccount.code} · ${row.cashAccount.name}`
                    : '',
              },
              {
                key: 'counterparty',
                header: 'Counterparty',
                value: (row) => row.counterparty || '',
              },
              {
                key: 'narration',
                header: 'Narration',
                value: (row) => row.narration || '',
              },
              {
                key: 'reference',
                header: 'Reference',
                value: (row) => row.reference || '',
              },
              {
                key: 'amount',
                header: 'Amount',
                value: (row) =>
                  `${row.direction === 'IN' ? '+' : '−'}${formatAmount(row.amount, row.currency)}`,
              },
            ]}
          />
          </ListActionsMenu>
          <Can resource="Cashbook" action="create">
            <Button
              text="New entry"
              type="button"
              icon={<Plus className="h-4 w-4" />}
              onClick={() => openNew(selectedDay ?? undefined)}
            />
          </Can>
        </div>
      </div>

      {!calendar && toReview > 0 ? (
        <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2 rounded-[2px] bg-amber-50 px-3 py-2 text-sm text-amber-900">
          <span>
            {toReview === 1 ? '1 old entry needs' : `${toReview} old entries need`} your accountant: transfers booked as income or expense, or money in another
            currency booked without a rate.
          </span>
          <button type="button" className="font-medium underline underline-offset-2" onClick={() => setReview(!review)}>
            {reviewing ? 'Show all entries' : 'Show them'}
          </button>
        </div>
      ) : null}

      {currencies.length > 1 ? (
        <Tabs<CashbookCurrency> variant="pills" tabs={currencies.map((c) => ({ id: c, label: c }))} value={currency} onChange={setCurrency} />
      ) : null}
      <div className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-3 [&>:last-child]:max-lg:col-span-2">
        {(
          [
            ['Money in', totals.in, 'success'],
            ['Money out', totals.out, totals.out > 0 ? 'destructive' : 'default'],
            ['Net', totals.in - totals.out, totals.in < totals.out ? 'destructive' : 'default'],
          ] as const
        ).map(([label, value, tone]) => (
          <StatCard
            key={label}
            label={label}
            value={periodDays.isLoading ? <ValueSkeleton /> : periodDays.error ? '—' : formatMoney(value, currency)}
            tone={tone}
            hint={selectedDay ? formatDate(parseDateValue(selectedDay)) : `${formatAmount(totals.count)} ${totals.count === 1 ? 'entry' : 'entries'} in this ${calendar ? 'month' : 'period'}`}
          />
        ))}
      </div>

      {calendar ? (
        monthDays.error ? (
          <ErrorState error={monthDays.error} onRetry={() => void monthDays.refetch()} />
        ) : (
          <CashbookCalendar
            month={month}
            onMonth={showMonth}
            days={calendarDays}
            isLoading={monthDays.isLoading}
            selected={selectedDay}
            onSelect={setDay}
            onAdd={canAccess('Cashbook', 'create') ? openNew : undefined}
          />
        )
      ) : null}

      {calendar && selectedDay ? (
        <div ref={dayEntries} className="scroll-mb-72 flex flex-wrap items-center justify-between gap-3">
          <h2 className="text-base font-medium">
            Entries on {new Date(`${selectedDay}T00:00:00`).toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'long' })}
          </h2>
          <button type="button" className="text-sm font-medium text-primary hover:underline" onClick={() => setDay(null)}>
            Close this day
          </button>
        </div>
      ) : null}

      {calendar && !day ? null : error ? (
        <ErrorState error={error} onRetry={() => refetch()} />
      ) : (
        <DataTable
          columns={columns}
          data={rows}
          isLoading={isLoading}
          emptyMessage={selectedDay ? 'No entries on this day' : 'No cashbook entries in this period'}
          pageSizeOptions={[20, 50, 100]}
          {...tableProps(data?.meta, rows.length)}
          storageKey="cashbook-table"
        />
      )}

      <CashbookEntrySheet
        open={sheetOpen}
        entry={editing}
        day={newDay}
        onClose={() => {
          setSheetOpen(false);
          setEditing(null);
        }}
      />
      <ConfirmModal
        open={!!toDelete}
        title="Delete cashbook entry?"
        message="The entry is removed and a reversing journal entry is posted. Continue?"
        confirmText="Delete"
        danger
        isLoading={deleteMutation.isPending}
        onClose={() => setToDelete(null)}
        onConfirm={() =>
          toDelete &&
          deleteMutation.mutate(toDelete.uuid, { onSuccess: () => setToDelete(null) })
        }
      />
    </>
  );
}
