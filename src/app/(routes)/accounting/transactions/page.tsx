'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { toast } from 'sonner';
import RootLayout from '../../layout';
import { EmptyState, ErrorState, ListToolbar, PageContainer, PageHeader } from '../../_shared/states';
import { Button } from '@/components/shadcn/button';
import { FIELD_INPUT, FIELD_LABEL, FIELD_SELECT } from '@/lib/field-styles';
import { accountLabel, loadChartAccounts, type ChartAccount } from '@/lib/chart-accounts';
import axios from 'config/axios.config';
import { formatAmount, today } from '../../_shared/format';
import useGetAllCustomers from '@potta/app/(routes)/customers/hooks/useGetAllCustomers';
import useGetAllVendors from '@potta/app/(routes)/vendors/hooks/useGetAllVendors';

type TxnRow = {
  uuid: string;
  date: string;
  description: string;
  amount: number;
  debitAccountId: string;
  creditAccountId: string;
  debitAccount: string;
  creditAccount: string;
  journalEntryId?: string;
  status: string;
};

const EMPTY = {
  transactionDate: today(),
  amount: '',
  description: '',
  debitAccountId: '',
  creditAccountId: '',
  customerId: '',
  vendorId: '',
};

export default function TransactionsPage() {
  const [rows, setRows] = useState<TxnRow[]>([]);
  const [accounts, setAccounts] = useState<ChartAccount[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<unknown>(null);
  const [form, setForm] = useState(EMPTY);
  const [saving, setSaving] = useState(false);
  const customers = useGetAllCustomers({ page: 1, limit: 100 });
  const vendors = useGetAllVendors({ page: 1, limit: 100 });

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [tx, chart] = await Promise.all([
        axios.get('/accounting/transactions', { params: { page: 1, limit: 100 } }),
        loadChartAccounts(),
      ]);
      setRows(tx.data?.data ?? []);
      setAccounts(chart);
    } catch (e) {
      setError(e);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  const options = useMemo(
    () => accounts.map((a) => ({ value: a.uuid, label: accountLabel(a) })),
    [accounts],
  );

  const save = async () => {
    if (!form.debitAccountId || !form.creditAccountId) {
      toast.error('Choose debit and credit accounts');
      return;
    }
    if (!Number(form.amount)) {
      toast.error('Enter an amount');
      return;
    }
    setSaving(true);
    try {
      await axios.post('/accounting/transactions', {
        transactionDate: form.transactionDate,
        amount: Number(form.amount),
        currency: 'XAF',
        transactionType: 'EXPENSE_REPORT',
        description: form.description || 'Recorded transaction',
        paymentMethod: 'CASH',
        debitAccountId: form.debitAccountId,
        creditAccountId: form.creditAccountId,
        customerId: form.customerId || undefined,
        vendorId: form.vendorId || undefined,
      });
      toast.success('Transaction posted to the ledger');
      setForm({ ...EMPTY, transactionDate: today() });
      await load();
    } catch (e: any) {
      toast.error(e?.response?.data?.message || 'Could not record transaction');
    } finally {
      setSaving(false);
    }
  };

  return (
    <RootLayout>
      <PageContainer>
        <PageHeader
          title="Transactions"
          description="Record money movements as a debit and a credit to ledger accounts."
        />
        <div className="mb-6 grid gap-3 rounded-[2px] border border-black/[0.08] bg-white p-4 md:grid-cols-2">
          <label className="block">
            <span className={FIELD_LABEL}>Date</span>
            <input type="date" className={FIELD_INPUT} value={form.transactionDate} onChange={(e) => setForm({ ...form, transactionDate: e.target.value })} />
          </label>
          <label className="block">
            <span className={FIELD_LABEL}>Amount</span>
            <input type="number" className={FIELD_INPUT} value={form.amount} onChange={(e) => setForm({ ...form, amount: e.target.value })} />
          </label>
          <label className="block md:col-span-2">
            <span className={FIELD_LABEL}>Description</span>
            <input className={FIELD_INPUT} value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} />
          </label>
          <label className="block">
            <span className={FIELD_LABEL}>Debit account</span>
            <select className={FIELD_SELECT} value={form.debitAccountId} onChange={(e) => setForm({ ...form, debitAccountId: e.target.value })}>
              <option value="">Select account</option>
              {options.map((o) => (
                <option key={o.value} value={o.value}>{o.label}</option>
              ))}
            </select>
          </label>
          <label className="block">
            <span className={FIELD_LABEL}>Credit account</span>
            <select className={FIELD_SELECT} value={form.creditAccountId} onChange={(e) => setForm({ ...form, creditAccountId: e.target.value })}>
              <option value="">Select account</option>
              {options.map((o) => (
                <option key={`c-${o.value}`} value={o.value}>{o.label}</option>
              ))}
            </select>
          </label>
          <label className="block">
            <span className={FIELD_LABEL}>Customer (optional)</span>
            <select className={FIELD_SELECT} value={form.customerId} onChange={(e) => setForm({ ...form, customerId: e.target.value })}>
              <option value="">None</option>
              {(customers.data?.data ?? []).map((c) => (
                <option key={c.uuid} value={c.uuid}>{`${c.firstName ?? ''} ${c.lastName ?? ''}`.trim() || c.customerId || c.uuid}</option>
              ))}
            </select>
          </label>
          <label className="block">
            <span className={FIELD_LABEL}>Vendor (optional)</span>
            <select className={FIELD_SELECT} value={form.vendorId} onChange={(e) => setForm({ ...form, vendorId: e.target.value })}>
              <option value="">None</option>
              {(vendors.data?.data ?? []).map((v) => (
                <option key={v.uuid} value={v.uuid}>{v.name}</option>
              ))}
            </select>
          </label>
          <div className="md:col-span-2">
            <Button type="button" onClick={() => void save()} disabled={saving}>
              {saving ? 'Posting…' : 'Record transaction'}
            </Button>
          </div>
        </div>

        <ListToolbar />
        {error ? (
          <ErrorState error={error} onRetry={() => void load()} />
        ) : loading ? (
          <p className="text-sm text-muted-foreground">Loading transactions…</p>
        ) : !rows.length ? (
          <EmptyState variant="plain" title="No transactions yet" description="Record a debit and credit to start the register." />
        ) : (
          <div className="overflow-x-auto rounded-[2px] border border-black/[0.08] bg-white">
            <table className="min-w-full text-sm">
              <thead className="bg-muted/40 text-left">
                <tr>
                  <th className="p-3">Date</th>
                  <th className="p-3">Description</th>
                  <th className="p-3 text-right">Amount</th>
                  <th className="p-3">Debit</th>
                  <th className="p-3">Credit</th>
                  <th className="p-3">Journal</th>
                  <th className="p-3">Status</th>
                </tr>
              </thead>
              <tbody>
                {rows.map((row) => (
                  <tr key={row.uuid} className="border-t border-black/[0.06]">
                    <td className="p-3">{String(row.date).slice(0, 10)}</td>
                    <td className="p-3">{row.description}</td>
                    <td className="p-3 text-right tabular-nums">{formatAmount(row.amount)}</td>
                    <td className="p-3">
                      <Link className="text-primary hover:underline" href={`/reports/view/account-activity?accountId=${row.debitAccountId}`}>
                        {row.debitAccount}
                      </Link>
                    </td>
                    <td className="p-3">
                      <Link className="text-primary hover:underline" href={`/reports/view/account-activity?accountId=${row.creditAccountId}`}>
                        {row.creditAccount}
                      </Link>
                    </td>
                    <td className="p-3">
                      {row.journalEntryId ? (
                        <Link className="text-primary hover:underline" href={`/accounting/journals?id=${row.journalEntryId}`}>
                          {row.journalEntryId.slice(0, 8)}
                        </Link>
                      ) : '—'}
                    </td>
                    <td className="p-3">{row.status}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </PageContainer>
    </RootLayout>
  );
}
