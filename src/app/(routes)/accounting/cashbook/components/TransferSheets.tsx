'use client';

import { useState } from 'react';
import { Controller, useForm } from 'react-hook-form';
import Button from '@potta/components/button';
import Input from '@potta/components/input';
import SearchSelect, { type Option } from '@potta/components/search-select';
import { FormDatePicker } from '@potta/components/ui/date-picker';
import { Sheet, SheetContent, SheetHeader, SheetTitle } from '@potta/components/ui/sheet';
import { Checkbox } from '@/components/shadcn/checkbox';
import { accountLabel } from '@/lib/chart-accounts';
import { formatMoney } from '@/lib/money';
import { today } from '../../../_shared/format';
import { useCashBalances, useCreateTransfer, useReceiveTransfer } from '../hooks';
import type { CashTransfer } from '../utils/types';

interface TransferForm {
  fromAccountId: string;
  toAccountId: string;
  amount: string;
  fee: string;
  transferDate: string;
  inTransit: boolean;
  reference: string;
  note: string;
}

/** Moves money between two of the company's own accounts. */
export function TransferSheet({ open, onClose }: { open: boolean; onClose: () => void }) {
  return (
    <Sheet open={open} onOpenChange={(next) => !next && onClose()}>
      <SheetContent side="right" className="w-full overflow-y-auto rounded-none sm:max-w-lg">
        <SheetHeader>
          <SheetTitle>New transfer</SheetTitle>
        </SheetHeader>
        {open ? <TransferFields onClose={onClose} /> : null}
      </SheetContent>
    </Sheet>
  );
}

function TransferFields({ onClose }: { onClose: () => void }) {
  // One key for this form, so a second click on Save records nothing more.
  const [requestKey] = useState(() => crypto.randomUUID());
  const { data: balances, isLoading } = useCashBalances();
  const create = useCreateTransfer();
  const { register, control, handleSubmit, watch, formState } = useForm<TransferForm>({
    defaultValues: { fromAccountId: '', toAccountId: '', amount: '', fee: '', transferDate: today(), inTransit: false, reference: '', note: '' },
  });
  const { errors } = formState;
  const [fromId, toId, amount] = watch(['fromAccountId', 'toAccountId', 'amount']);
  const accounts = balances?.accounts ?? [];
  const options: Option[] = accounts.map((a) => ({ value: a.uuid, label: accountLabel(a) }));
  const from = accounts.find((a) => a.uuid === fromId);
  const to = accounts.find((a) => a.uuid === toId);
  const short = from && Number(amount) > from.currentBalance;

  const save = handleSubmit((values) =>
    create.mutate(
      {
        fromAccountId: values.fromAccountId,
        toAccountId: values.toAccountId,
        amount: Number(values.amount),
        fee: Number(values.fee) || undefined,
        transferDate: values.transferDate,
        inTransit: values.inTransit || undefined,
        reference: values.reference.trim(),
        note: values.note.trim(),
        requestKey,
      },
      { onSuccess: onClose },
    ),
  );

  const account = (name: 'fromAccountId' | 'toAccountId', label: string, other: string, balance?: number) => (
    <div>
      <Controller
        name={name}
        control={control}
        rules={{ required: 'Choose an account', validate: (id) => id !== other || 'Choose two different accounts' }}
        render={({ field }) => (
          <SearchSelect
            label={label}
            required
            options={options}
            value={options.find((o) => o.value === field.value)}
            onChange={(o) => field.onChange(o?.value ?? '')}
            placeholder={isLoading ? 'Loading accounts…' : 'Choose an account'}
            error={errors[name]?.message}
          />
        )}
      />
      {balance !== undefined ? <p className="mt-1 text-xs text-muted-foreground">Balance in the books: {formatMoney(balance)}</p> : null}
    </div>
  );

  return (
    <form onSubmit={save} className="mt-6 space-y-4" noValidate>
      <p className="text-sm text-muted-foreground">Move money between your own accounts. It is not counted as income or expense.</p>
      {account('fromAccountId', 'From', toId, from?.currentBalance)}
      {account('toAccountId', 'To', fromId, to?.currentBalance)}
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        <Input
          type="number"
          name="amount"
          label="Amount (FCFA)"
          required
          register={((name: 'amount') => register(name, { validate: (v) => Number(v) > 0 || 'Enter an amount' })) as never}
          errors={errors.amount}
          outlined
        />
        <Input
          type="number"
          name="fee"
          label="Bank fee"
          placeholder="0"
          register={((name: 'fee') => register(name, { validate: (v) => !v || Number(v) >= 0 || 'The fee cannot be negative' })) as never}
          errors={errors.fee}
          outlined
        />
      </div>
      {short ? (
        <p role="status" className="rounded-[2px] bg-amber-50 px-3 py-2 text-sm text-amber-900">
          This is more than the books show in {from.name}. You can still save it, but check the amount.
        </p>
      ) : null}
      <FormDatePicker control={control} name="transferDate" id="transferDate" label="Date" required outlined />
      <Controller
        name="inTransit"
        control={control}
        render={({ field }) => (
          <label className="flex cursor-pointer items-start gap-3 text-sm">
            <Checkbox className="mt-0.5" checked={field.value} onCheckedChange={(on) => field.onChange(on === true)} />
            <span>
              The money is still on its way
              <span className="block text-xs text-muted-foreground">It waits as “In transit” until someone confirms that it arrived.</span>
            </span>
          </label>
        )}
      />
      <Input type="text" name="reference" label="Reference" placeholder="Deposit slip number" register={register} outlined />
      <Input type="text" name="note" label="Note" register={register} outlined />
      <div className="flex justify-end gap-2 pt-4">
        <Button text="Cancel" type="button" theme="gray" color onClick={onClose} />
        <Button text="Save transfer" type="submit" isLoading={create.isPending} disabled={create.isPending} />
      </div>
    </form>
  );
}

/** Confirms that the money of a transfer arrived. */
export function ReceiveSheet({ transfer, onClose }: { transfer: CashTransfer | null; onClose: () => void }) {
  return (
    <Sheet open={!!transfer} onOpenChange={(next) => !next && onClose()}>
      <SheetContent side="right" className="w-full overflow-y-auto rounded-none sm:max-w-lg">
        <SheetHeader>
          <SheetTitle>Money received</SheetTitle>
        </SheetHeader>
        {transfer ? <ReceiveFields key={transfer.uuid} transfer={transfer} onClose={onClose} /> : null}
      </SheetContent>
    </Sheet>
  );
}

function ReceiveFields({ transfer, onClose }: { transfer: CashTransfer; onClose: () => void }) {
  const receive = useReceiveTransfer();
  const sent = Number(transfer.amount);
  const { register, control, handleSubmit, watch, formState } = useForm({
    defaultValues: { receivedAmount: String(sent), receivedDate: today(), differenceReason: '' },
  });
  const { errors } = formState;
  const typed = watch('receivedAmount');
  const difference = typed === '' ? 0 : Math.round((Number(typed) - sent) * 100) / 100;

  const save = handleSubmit((values) =>
    receive.mutate(
      {
        id: transfer.uuid,
        data: { receivedAmount: Number(values.receivedAmount), receivedDate: values.receivedDate, differenceReason: difference ? values.differenceReason.trim() : undefined },
      },
      { onSuccess: onClose },
    ),
  );

  return (
    <form onSubmit={save} className="mt-6 space-y-4" noValidate>
      <p className="text-sm text-muted-foreground">
        {formatMoney(sent)} was sent from {transfer.fromAccount.name} to {transfer.toAccount.name}.
      </p>
      <Input
        type="number"
        name="receivedAmount"
        label="Amount received (FCFA)"
        required
        register={((name: 'receivedAmount') => register(name, { validate: (v) => (v !== '' && Number(v) >= 0) || 'Enter the amount that arrived' })) as never}
        errors={errors.receivedAmount}
        outlined
      />
      <FormDatePicker control={control} name="receivedDate" id="receivedDate" label="Date received" required outlined />
      {difference ? (
        <>
          <p role="status" className="rounded-[2px] bg-amber-50 px-3 py-2 text-sm text-amber-900">
            {formatMoney(Math.abs(difference))} {difference < 0 ? 'is missing. It will be booked as a cash shortage.' : 'extra. It will be booked as a cash surplus.'}
          </p>
          <Input
            type="text"
            name="differenceReason"
            label="Why is it different?"
            required
            register={((name: 'differenceReason') => register(name, { validate: (v) => !!v.trim() || 'Enter a reason' })) as never}
            errors={errors.differenceReason}
            outlined
          />
        </>
      ) : null}
      <div className="flex justify-end gap-2 pt-4">
        <Button text="Cancel" type="button" theme="gray" color onClick={onClose} />
        <Button text="Confirm" type="submit" isLoading={receive.isPending} disabled={receive.isPending} />
      </div>
    </form>
  );
}
