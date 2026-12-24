'use client';

import SearchableSelect from '@/components/searchableSelect';
import useGetAllCustomers from '@potta/app/(routes)/customers/hooks/useGetAllCustomers';

const WALK_IN_CUSTOMER_ID = 'WALK-IN';

interface Props {
  value: string;
  onChange: (customerId: string) => void;
  /** Credit sales must name a customer. */
  required?: boolean;
}

/** Optional customer for a till sale; empty means the walk-in customer. */
export default function CustomerPicker({ value, onChange, required }: Props) {
  const { data, isLoading } = useGetAllCustomers({ page: 1, limit: 100 });
  const options = (data?.data ?? [])
    .filter((c) => String(c.customerId) !== WALK_IN_CUSTOMER_ID)
    .map((c) => ({ value: c.uuid, label: [c.firstName, c.lastName].filter(Boolean).join(' ') || c.email || c.phone || 'Customer' }));

  return (
    <SearchableSelect
      label="Customer"
      required={required}
      options={options}
      selectedValue={value}
      onChange={onChange}
      isLoading={isLoading}
      placeholder={isLoading ? 'Loading customers…' : required ? 'Choose a customer for credit' : 'Walk-in customer'}
      error={required && !value ? 'Credit needs a customer' : undefined}
    />
  );
}
