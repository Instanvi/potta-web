'use client';
import { useMemo, useState, useSyncExternalStore } from 'react';
import { ColumnDef } from '@tanstack/react-table';
import { Pencil, Plus, Trash2 } from 'lucide-react';
import { DataTable } from '@potta/components/ui/data-table';
import { useServerPagination } from '@/hooks/use-server-pagination';
import Button from '@potta/components/button';
import Input from '@potta/components/input';
import { DateRangePicker, parseDateValue } from '@potta/components/ui/date-picker';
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
import { CalendarBlank } from '@phosphor-icons/react';
import { formatMoney } from '@/lib/money';
import { ValueSkeleton } from '@/components/skeletons/blocks';

const CALENDAR_KEY = 'potta.cashbook.calendar';
const calendarListeners = new Set<() => void>();

/** Whether the calendar is shown. On until the user hides it; the choice is remembered. */
function useCalendarShown() {
  const shown = useSyncExternalStore(
    (tell) => {
      calendarListeners.add(tell);
      return () => void calendarListeners.delete(tell);
    },
    () => localStorage.getItem(CALENDAR_KEY) !== 'hidden',
    () => true,
  );
  const setShown = (next: boolean) => {
    if (next) localStorage.removeItem(CALENDAR_KEY);
    else localStorage.setItem(CALENDAR_KEY, 'hidden');
    calendarListeners.forEach((tell) => tell());
  };
  return [shown, setShown] as const;
}

const CashbookTable = () => {
  const { canAccess } = useCan();
  const [calendar, setCalendar] = useCalendarShown();
  const [month, setMonth] = useState(() => today().slice(0, 7));
  const [chosenCurrency, setCurrency] = useState<CashbookCurrency | null>(null);
  const [startDate, setStartDate] = useState(startOfMonth());
  const [endDate, setEndDate] = useState(() => monthRange(today().slice(0, 7)).to);
  const [direction, setDirection] = useState<'' | CashbookDirection>('');
  const [cashAccountId, setCashAccountId] = useState('');
  const [reference, setReference] = useState('');

  const { page, limit, tableProps } = useServerPagination({
    pageSize: 20,
    resetOn: [startDate, endDate, direction, cashAccountId, reference],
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
  const period: CashbookFilter = { ...between(startDate, endDate), ...common };
  const filter: CashbookFilter = { page, limit, sortBy: 'transactionDate:DESC', ...period };
  const selectedDay = startDate && startDate === endDate ? startDate : null;
  const showRange = (from: string, to: string) => {
    setStartDate(from);
    setEndDate(to);
  };
  const showMonth = (next: string) => {
    setMonth(next);
    const { from, to } = monthRange(next);
    showRange(from, to);
  };
  const { data, isLoading, error, refetch } = useCashbookEntries(filter);
  const { data: cashAccounts = [] } = useCashAccounts();
  const deleteMutation = useDeleteCashbookEntry();

  const [sheetOpen, setSheetOpen] = useState(false);
  const [newDay, setNewDay] = useState<string>();
  const [editing, setEditing] = useState<CashbookEntry | null>(null);
  const [toDelete, setToDelete] = useState<CashbookEntry | null>(null);

  const rows = data?.data ?? [];
  // Over the whole period, not only the page of the table that is open.
  const periodDays = useCashbookDays(period);
  const { from: monthStart, to: monthEnd } = monthRange(month);
  const monthDays = useCashbookDays({ ...between(monthStart, monthEnd), ...common }, calendar);
  const currencies = [...new Set([...(periodDays.data ?? []), ...(monthDays.data ?? [])].map((d) => d.currency))].sort();
  const currency = chosenCurrency && currencies.includes(chosenCurrency) ? chosenCurrency : currencies.includes('XAF') ? 'XAF' : (currencies[0] ?? 'XAF');
  const totals = (periodDays.data ?? [])
    .filter((d) => d.currency === currency)
    .reduce((sum, d) => ({ in: sum.in + d.moneyIn, out: sum.out + d.moneyOut, count: sum.count + d.count }), { in: 0, out: 0, count: 0 });
  const calendarDays = useMemo(() => (monthDays.data ?? []).filter((d) => d.currency === currency), [monthDays.data, currency]);

  const openNew = (day?: string) => {
    setEditing(null);
    setNewDay(day);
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
    <div className="flex flex-col gap-4">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div className="grid w-full grid-cols-2 items-end gap-3 sm:flex sm:w-auto sm:flex-wrap">
          <DateRangePicker
            id="cashbookPeriod"
            label="Period"
            className="col-span-2 w-full sm:w-72"
            clearable
            value={{ from: startDate, to: endDate }}
            onChange={({ from, to }) => {
              showRange(from ?? '', to ?? '');
              if (from) setMonth(from.slice(0, 7));
            }}
          />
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
            <Select
              label="Account"
              options={[
                { value: '', label: 'All accounts' },
                ...cashAccounts.map((a) => ({ value: a.uuid, label: `${a.code} · ${a.name}` })),
              ]}
              selectedValue={cashAccountId}
              onChange={(v: string) => setCashAccountId(v)}
              bg="bg-white"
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
          <Button
            text={calendar ? 'Hide calendar' : 'Show calendar'}
            type="button"
            theme="outline"
            color
            icon={<CalendarBlank size={16} />}
            onClick={() => setCalendar(!calendar)}
          />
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
            hint={selectedDay ? formatDate(parseDateValue(selectedDay)) : `${formatAmount(totals.count)} ${totals.count === 1 ? 'entry' : 'entries'} in this period`}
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
            onSelect={(day) => (day ? showRange(day, day) : showMonth(month))}
            onAdd={canAccess('Cashbook', 'create') ? openNew : undefined}
          />
        )
      ) : null}

      {calendar && selectedDay ? (
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="text-base font-medium">
            Entries on {new Date(`${selectedDay}T00:00:00`).toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'long' })}
          </h2>
          <button type="button" className="text-sm font-medium text-primary hover:underline" onClick={() => showMonth(month)}>
            Show the whole month
          </button>
        </div>
      ) : null}

      {error ? (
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
    </div>
  );
};

export default CashbookTable;
