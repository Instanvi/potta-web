'use client';

import { useState, type FormEvent } from 'react';
import Button from '@potta/components/button';
import Input from '@potta/components/input';
import SearchSelect, { type Option } from '@potta/components/search-select';
import { Sheet, SheetContent, SheetHeader, SheetTitle } from '@potta/components/ui/sheet';
import { useCan } from '@/components/auth/can';
import { accountLabel, useChartAccounts } from '@/lib/chart-accounts';
import { formatMoney } from '@/lib/money';
import { cn } from '@/lib/utils';
import { formatDateTime } from '../../../_shared/format';
import { useApproveTill, useCloseTill, useOpenTill, type CurrentTills, type TillSession } from '../_hooks';

/** Notes and coins of the CFA franc. */
const CASH_VALUES = [10000, 5000, 2000, 1000, 500, 250, 200, 100, 50, 25, 10, 5];

function Panel({ title, open, onClose, children }: { title: string; open: boolean; onClose: () => void; children: React.ReactNode }) {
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

export function OpenTillSheet({ open, tills, onClose }: { open: boolean; tills?: CurrentTills; onClose: () => void }) {
  return (
    <Panel title="Open a till" open={open} onClose={onClose}>
      <OpenTillForm tills={tills} onClose={onClose} />
    </Panel>
  );
}

function OpenTillForm({ tills, onClose }: { tills?: CurrentTills; onClose: () => void }) {
  const { data: accounts = [], isLoading } = useChartAccounts();
  const openTill = useOpenTill();
  const busy = new Set(tills?.open.map((t) => t.cashAccountId));
  const options: Option[] = accounts
    .filter((a) => a.code.startsWith('57') && a.code.length >= 3 && !busy.has(a.uuid))
    .map((a) => ({ value: a.uuid, label: accountLabel(a) }));
  const [accountId, setAccountId] = useState('');
  const [cash, setCash] = useState('');
  const [tried, setTried] = useState(false);
  const last = tills?.lastCounts.find((l) => l.cashAccountId === accountId);
  const missing = cash.trim() === '' || !(Number(cash) >= 0);

  const submit = (e: FormEvent) => {
    e.preventDefault();
    setTried(true);
    if (!accountId || missing) return;
    openTill.mutate({ cashAccountId: accountId, openingCash: Number(cash) }, { onSuccess: onClose });
  };
  return (
    <form onSubmit={submit} className="mt-6 space-y-4" noValidate>
      <p className="text-sm text-muted-foreground">
        Count the cash in the till before the first sale. Sales at the register go to account 571, so choose that one for the register.
      </p>
      <SearchSelect
        label="Till"
        required
        options={options}
        value={options.find((o) => o.value === accountId)}
        onChange={(o) => setAccountId(String(o?.value ?? ''))}
        placeholder={isLoading ? 'Loading…' : 'Choose a cash account'}
        error={tried && !accountId ? 'Choose a till' : undefined}
      />
      <Input
        type="number"
        name="openingCash"
        label="Cash in the till (FCFA)"
        required
        value={cash}
        onchange={(e) => setCash(e.target.value)}
        errors={tried && missing ? { message: 'Enter the cash in the till. Enter 0 when it is empty.' } : undefined}
        outlined
      />
      {last && cash !== '' && Number(cash) !== last.countedCash ? (
        <p role="status" className="rounded-[2px] bg-amber-50 px-3 py-2 text-sm text-amber-900">
          The last count of this till was {formatMoney(last.countedCash)}, on {formatDateTime(last.closedAt)}.
        </p>
      ) : null}
      <div className="flex justify-end gap-2 pt-4">
        <Button text="Cancel" type="button" theme="gray" color onClick={onClose} />
        <Button text="Open till" type="submit" isLoading={openTill.isPending} disabled={openTill.isPending} />
      </div>
    </form>
  );
}

export function CloseTillSheet({ till, onClose, onClosed }: { till: TillSession | null; onClose: () => void; onClosed: (till: TillSession) => void }) {
  return (
    <Panel title={till ? `Close ${till.cashAccount.name}` : 'Close till'} open={!!till} onClose={onClose}>
      {till ? <CloseTillForm till={till} onClose={onClose} onClosed={onClosed} /> : null}
    </Panel>
  );
}

function CloseTillForm({ till, onClose, onClosed }: { till: TillSession; onClose: () => void; onClosed: (till: TillSession) => void }) {
  const closeTill = useCloseTill();
  const [pieces, setPieces] = useState<Record<number, string>>({});
  const [note, setNote] = useState('');
  const [emptySure, setEmptySure] = useState(false);
  const count = Object.fromEntries(
    Object.entries(pieces)
      .map(([value, n]) => [value, Math.max(0, Math.floor(Number(n) || 0))] as const)
      .filter(([, n]) => n > 0),
  );
  const total = Object.entries(count).reduce((sum, [value, n]) => sum + Number(value) * n, 0);

  const submit = (e: FormEvent) => {
    e.preventDefault();
    if (!total && !emptySure) {
      setEmptySure(true);
      return;
    }
    closeTill.mutate({ id: till.uuid, count, note: note.trim() || undefined }, { onSuccess: onClosed });
  };
  return (
    <form onSubmit={submit} className="mt-6 space-y-4" noValidate>
      <p className="text-sm text-muted-foreground">Count the notes and coins. You will see what the till should hold after you close it.</p>
      <div className="divide-y divide-[#EEEEEE] border-y border-[#EEEEEE]">
        {CASH_VALUES.map((value) => (
          <label key={value} className="flex items-center gap-3 py-1.5 text-sm">
            <span className="w-16 text-right font-medium tabular-nums">{value.toLocaleString('en-US')}</span>
            <span aria-hidden className="text-muted-foreground">
              ×
            </span>
            <input
              type="number"
              inputMode="numeric"
              min={0}
              step={1}
              aria-label={`Number of ${value}`}
              value={pieces[value] ?? ''}
              onChange={(e) => {
                setEmptySure(false);
                setPieces((prev) => ({ ...prev, [value]: e.target.value }));
              }}
              className="h-10 w-24 rounded-[2px] border border-input bg-white px-3 tabular-nums outline-none focus:border-primary"
            />
            <span className="ml-auto tabular-nums text-muted-foreground">{count[value] ? formatMoney(value * count[value]) : '—'}</span>
          </label>
        ))}
      </div>
      <p className="flex items-baseline justify-between text-base font-medium" aria-live="polite">
        Counted <span className="text-xl tabular-nums">{formatMoney(total)}</span>
      </p>
      <Input type="text" name="note" label="Note" value={note} onchange={(e) => setNote(e.target.value)} outlined />
      {emptySure ? (
        <p role="alert" className="rounded-[2px] bg-amber-50 px-3 py-2 text-sm text-amber-900">
          You counted nothing. Press “Close till” again if the till is really empty.
        </p>
      ) : null}
      <div className="flex justify-end gap-2 pt-4">
        <Button text="Cancel" type="button" theme="gray" color onClick={onClose} />
        <Button text="Close till" type="submit" isLoading={closeTill.isPending} disabled={closeTill.isPending} />
      </div>
    </form>
  );
}

/** The closing report of a session. */
export function TillReportSheet({ till, onClose }: { till: TillSession | null; onClose: () => void }) {
  return (
    <Panel title={till ? till.cashAccount.name : 'Till'} open={!!till} onClose={onClose}>
      {till ? <TillReport till={till} onDone={onClose} /> : null}
    </Panel>
  );
}

function TillReport({ till, onDone }: { till: TillSession; onDone: () => void }) {
  const { canAccess } = useCan();
  const approve = useApproveTill();
  const [reason, setReason] = useState('');
  const difference = Number(till.difference ?? 0);
  const line = (label: string, value: string, strong = false, tone = '') => (
    <div className={cn('flex justify-between gap-4 py-2 text-sm', strong && 'text-base font-medium', tone)}>
      <dt>{label}</dt>
      <dd className="tabular-nums">{value}</dd>
    </div>
  );
  return (
    <div className="mt-6 space-y-5">
      <p className="text-sm text-muted-foreground">
        Opened by {till.openedByName ?? 'someone'} on {formatDateTime(till.openedAt)}
        {till.closedAt ? (
          <>
            <br />
            Closed by {till.closedByName ?? 'someone'} on {formatDateTime(till.closedAt)}
          </>
        ) : null}
      </p>
      <dl className="divide-y divide-[#EEEEEE] border-y border-[#EEEEEE]">
        {line('Cash at opening', formatMoney(till.openingCash))}
        {till.closedAt ? (
          <>
            {line('Cash in', `+${formatMoney(till.cashIn)}`)}
            {line('Cash out', `−${formatMoney(till.cashOut)}`)}
            {line('Should hold', formatMoney(till.expectedCash), true)}
            {line('Counted', formatMoney(till.countedCash), true)}
            {line(
              difference < 0 ? 'Missing' : difference > 0 ? 'Extra' : 'Difference',
              formatMoney(Math.abs(difference)),
              true,
              difference < 0 ? 'text-destructive' : 'text-success',
            )}
          </>
        ) : null}
      </dl>
      {till.sales?.length ? (
        <div>
          <h3 className="text-sm font-medium">Sales at the register in this shop</h3>
          <dl className="mt-1">{till.sales.map((s) => <div key={s.account}>{line(s.account, formatMoney(s.amount))}</div>)}</dl>
        </div>
      ) : null}
      {till.note ? <p className="text-sm">Note: {till.note}</p> : null}
      {till.status === 'APPROVED' ? (
        <p className="text-sm">
          Approved by {till.approvedByName ?? 'a manager'}: {till.differenceReason}
        </p>
      ) : null}
      {till.status === 'TO_APPROVE' ? (
        canAccess('Cashbook', 'update') ? (
          <form
            className="space-y-3"
            onSubmit={(e) => {
              e.preventDefault();
              approve.mutate({ id: till.uuid, reason: reason.trim() }, { onSuccess: onDone });
            }}
          >
            <Input type="text" name="reason" label="Why is there a difference?" required value={reason} onchange={(e) => setReason(e.target.value)} outlined />
            <p className="text-xs text-muted-foreground">Approving books the difference, so the cash in the books equals the count.</p>
            <Button text="Approve" type="submit" disabled={reason.trim().length < 3 || approve.isPending} isLoading={approve.isPending} />
          </form>
        ) : (
          <p className="rounded-[2px] bg-amber-50 px-3 py-2 text-sm text-amber-900">A manager must approve this difference.</p>
        )
      ) : null}
    </div>
  );
}
