'use client';

import { FIELD_LABEL, FIELD_SELECT } from '@/lib/field-styles';
import { accountLabel, cashAccounts } from '@/lib/chart-accounts';
import { useChartAccounts } from '../_hooks';

/** Cash, bank or mobile money account the money leaves from. */
export function CashAccountSelect({
  label = 'Pay from',
  value,
  onChange,
}: {
  label?: string;
  value: string;
  onChange: (id: string) => void;
}) {
  const { data = [], isLoading } = useChartAccounts();
  return (
    <label className="block">
      <span className={FIELD_LABEL}>{label}</span>
      <select value={value} onChange={(e) => onChange(e.target.value)} className={FIELD_SELECT}>
        <option value="">{isLoading ? 'Loading accounts…' : 'Cash (571)'}</option>
        {cashAccounts(data)
          .filter((a) => a.code !== '571')
          .map((a) => (
            <option key={a.uuid} value={a.uuid}>
              {accountLabel(a)}
            </option>
          ))}
      </select>
    </label>
  );
}
