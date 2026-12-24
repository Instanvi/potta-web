'use client';
import { useEffect, useState } from 'react';
import Modal from '@potta/components/modal';
import Button from '@potta/components/button';
import Input from '@potta/components/input';
import PaymentMethodSelect from '@potta/components/payment-method-select';
import { formatMoney } from '../../utils/format';
import { usePayBill } from '../hooks';
import { Bill } from '../utils/types';
import { useInvalidateSettlements, useSettlement } from '@/hooks/use-settlements';
import { accountLabel, cashAccounts, useChartAccounts } from '@/lib/chart-accounts';

interface Props {
  bill: Bill | null;
  onClose: () => void;
}

const PayBillModal = ({ bill, onClose }: Props) => {
  const pay = usePayBill();
  const total = Number(bill?.invoiceTotal ?? 0);
  const [paymentMethod, setPaymentMethod] = useState('BANK_TRANSFER');
  const [paymentReference, setPaymentReference] = useState('');
  /** Null until it is typed: all that is owed. */
  const [typed, setTyped] = useState<string | null>(null);
  const [requestKey, setRequestKey] = useState('');
  const [paymentAccountId, setPaymentAccountId] = useState('');
  const { data: chart = [] } = useChartAccounts();
  const accounts = cashAccounts(chart).filter((a) => a.code.length >= 3);
  const { data: settlement, isLoading: owedLoading } = useSettlement(bill?.uuid ?? '', !!bill);
  const invalidate = useInvalidateSettlements();
  const open = settlement?.open ?? total;
  const amount = typed ?? String(open);

  useEffect(() => {
    if (!bill) return;
    setPaymentMethod((bill.paymentMethod || 'BANK_TRANSFER').trim() || 'BANK_TRANSFER');
    setPaymentReference('');
    setTyped(null);
    setRequestKey(crypto.randomUUID());
    setPaymentAccountId('');
  }, [bill]);

  const amountNumber = Number(amount);
  const amountError =
    !(amountNumber > 0)
      ? 'Enter the amount paid'
      : amountNumber - open >= 0.01
        ? `Only ${formatMoney(open, bill?.currency)} is still owed`
        : undefined;

  return (
    <Modal
      open={!!bill}
      setOpen={(value) => !value && onClose()}
      title={`Record payment · ${bill?.code ?? ''}`}
      width="max-w-lg"
    >
      <div className="space-y-4 px-6 pb-6">
        <p className="text-sm text-gray-600">
          Records a payment made outside Potta (bank, cash, mobile money) in the books. Enter less than what is owed for a
          part payment.
        </p>
        <PaymentMethodSelect
          value={paymentMethod}
          onChange={setPaymentMethod}
          label="Payment method"
        />
        <label className="block text-sm">
          Cash / bank account
          <select
            className="mt-1 w-full rounded border px-3 py-2"
            value={paymentAccountId}
            onChange={(e) => setPaymentAccountId(e.target.value)}
          >
            <option value="">Default from payment method</option>
            {accounts.map((a) => (
              <option key={a.uuid} value={a.uuid}>{accountLabel(a)}</option>
            ))}
          </select>
        </label>
        <Input
          type="text"
          name="paymentReference"
          label="Reference"
          placeholder="Bank transfer ID, receipt number..."
          value={paymentReference}
          onchange={(e) => setPaymentReference(e.target.value)}
        />
        <Input
          type="number"
          name="amount"
          label={`Amount (${bill?.currency ?? 'XAF'})`}
          value={amount}
          min={0}
          onchange={(e) => setTyped(e.target.value)}
          errors={amountError}
        />
        <div className="flex justify-end gap-2 pt-2">
          <Button text="Cancel" type="button" theme="gray" color onClick={onClose} />
          <Button
            text="Record payment"
            type="button"
            isLoading={pay.isPending}
            disabled={pay.isPending || owedLoading || !!amountError || !paymentMethod}
            onClick={() =>
              bill &&
              pay.mutate(
                {
                  id: bill.uuid,
                  data: {
                    paymentMethod,
                    amount: amountNumber,
                    requestKey,
                    paymentReference: paymentReference.trim() || undefined,
                    paymentAccountId: paymentAccountId || undefined,
                  },
                },
                {
                  onSuccess: () => {
                    invalidate();
                    onClose();
                  },
                },
              )
            }
          />
        </div>
      </div>
    </Modal>
  );
};

export default PayBillModal;
