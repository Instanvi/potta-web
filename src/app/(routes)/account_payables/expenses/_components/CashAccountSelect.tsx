'use client';

import SearchableSelect from '@/components/searchableSelect';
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
    <SearchableSelect
      label={label}
      options={cashAccounts(data)
        .filter((a) => a.code !== '571')
        .map((a) => ({ value: a.uuid, label: accountLabel(a) }))}
      selectedValue={value}
      onChange={onChange}
      placeholder={isLoading ? 'Loading accounts…' : 'Cash (571)'}
    />
  );
}
