'use client';
import React, { useState } from 'react';
import Link from 'next/link';
import { useParams } from 'next/navigation';
import Button from '@potta/components/button';
import Input from '@potta/components/input';
import PaymentMethodSelect from '@potta/components/payment-method-select';
import { Can } from '@/components/auth/can';
import RootLayout from '../../../layout';
import { PageContainer, PageHeader } from '../../../_shared/states';
import useGetOneInvoice from '../../invoice/_hooks/useGetOneInvoice';
import usePayInvoice from '../../invoice/_hooks/usePayInvoice';
import { useInvalidateSettlements, useSettlement } from '@/hooks/use-settlements';
import { accountLabel, cashAccounts, useChartAccounts } from '@/lib/chart-accounts';
import { formatMoney } from '@/lib/money';
import { FieldsSkeleton, HintSkeleton, ValueSkeleton } from '@/components/skeletons/blocks';

const PAYABLE_STATUSES = ['APPROVED', 'OVERDUE'];

const PayNowPage = () => {
  const params = useParams();
  const invoiceId = (params?.invoiceid as string) || '';
  const { data: invoice, isLoading, error } = useGetOneInvoice(invoiceId);
  const payMutation = usePayInvoice(invoiceId);
  const [paymentMethod, setPaymentMethod] = useState('CASH');
  const [paymentReference, setPaymentReference] = useState('');
  const [paymentAccountId, setPaymentAccountId] = useState('');
  const { data: chart = [] } = useChartAccounts();
  const accounts = cashAccounts(chart).filter((a) => a.code.length >= 3);
  // A new key after each saved payment: clicking twice records one, paying the next part records another.
  const [requestKey, setRequestKey] = useState(() => crypto.randomUUID());
  /** Null until it is typed: all that is owed. */
  const [typed, setTyped] = useState<string | null>(null);
  const invalidate = useInvalidateSettlements();

  const total = Number(invoice?.invoiceTotal ?? 0);
  const currency: string = invoice?.currency || '';
  const status: string = invoice?.status || '';
  const canPay = PAYABLE_STATUSES.includes(status);
  const { data: settlement, isLoading: owedLoading } = useSettlement(invoice?.uuid ?? '', canPay);
  const open = settlement?.open ?? total;
  const amount = typed ?? String(open);
  const amountError =
    !(Number(amount) > 0) ? 'Enter the amount received' : Number(amount) - open >= 0.01 ? `Only ${formatMoney(open, currency)} is still owed` : undefined;
  const customerName = invoice?.customer
    ? [invoice.customer.firstName, invoice.customer.lastName]
        .filter(Boolean)
        .join(' ') || invoice.customer.email
    : '';

  const handlePay = () => {
    if (!paymentMethod || amountError) return;
    payMutation.mutate({
      paymentMethod,
      amount: Number(amount),
      requestKey,
      paymentReference: paymentReference.trim() || undefined,
      paymentAccountId: paymentAccountId || undefined,
    }, {
      onSuccess: () => {
        setRequestKey(crypto.randomUUID());
        setTyped(null);
        setPaymentReference('');
        invalidate();
      },
    });
  };

  return (
    <RootLayout>
      <PageContainer>
        <PageHeader
          title="Record invoice payment"
          description="Record a payment already collected for an approved or overdue invoice."
        />
        <div className="dashboard-panel mx-auto max-w-md p-8">
          {isLoading ? (
            <div className="flex flex-col items-center gap-3">
              <HintSkeleton className="w-40" />
              <HintSkeleton className="w-20" />
              <ValueSkeleton className="h-10 sm:h-10 sm:w-48" />
              <FieldsSkeleton fields={3} columns={1} className="mt-6 w-full" />
            </div>
          ) : error || !invoice ? (
            <div className="py-10 text-center text-destructive">
              Invoice not found.
            </div>
          ) : (
            <div className="flex flex-col gap-6">
              <div className="flex flex-col items-center gap-2">
                <div className="text-gray-500 text-sm">
                  Invoice {invoice.invoiceId || invoice.code || invoice.uuid}
                  {customerName ? ` · ${customerName}` : ''}
                </div>
                <div className="text-gray-700 font-medium">Amount Due</div>
                <div className="text-4xl font-semibold tabular-nums text-primary">
                  {canPay && owedLoading ? <ValueSkeleton className="h-10 sm:h-10 sm:w-48" /> : formatMoney(canPay ? open : total, currency)}
                </div>
                {canPay && settlement && settlement.settled > 0 ? (
                  <p className="text-sm text-muted-foreground">
                    {formatMoney(settlement.settled, currency)} of {formatMoney(total, currency)} already paid
                  </p>
                ) : null}
                <span className="text-xs uppercase tracking-wide rounded-full px-2 py-0.5 border border-gray-300 text-gray-600">
                  {status}
                </span>
              </div>

              {status === 'PAID' ? (
                <div className="text-center font-medium text-primary">
                  This invoice has been paid.
                </div>
              ) : !canPay ? (
                <div className="text-center text-gray-600 text-sm">
                  Only approved or overdue invoices can be paid. Approve the
                  invoice first.
                </div>
              ) : (
                <Can resource="Invoice" action={['pay', 'update']}>
                  <div className="flex flex-col gap-4">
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
                      label="Payment reference (optional)"
                      placeholder="e.g. mobile money transaction ID"
                      value={paymentReference}
                      onchange={(e) => setPaymentReference(e.target.value)}
                    />
                    <Input
                      type="number"
                      name="amount"
                      label={`Amount received (${currency})`}
                      value={amount}
                      min={0}
                      onchange={(e) => setTyped(e.target.value)}
                      errors={amountError}
                    />
                    <p className="text-xs text-gray-500">
                      This records money you already received. Enter less than what is owed for a part payment.
                    </p>
                    <Button
                      onClick={handlePay}
                      text={amountError ? 'Record payment' : `Record payment of ${formatMoney(amount, currency)}`}
                      type="button"
                      isLoading={payMutation.isPending}
                      disabled={payMutation.isPending || owedLoading || !paymentMethod || !!amountError}
                      width="full"
                    />
                  </div>
                </Can>
              )}

              <Link
                href="/account_receivables/invoice"
                className="text-center text-sm text-primary hover:underline"
              >
                Back to invoices
              </Link>
            </div>
          )}
        </div>
      </PageContainer>
    </RootLayout>
  );
};

export default PayNowPage;
