import React, { ReactNode } from 'react';
import Select from '@potta/components/select';
import SharedConfirmDialog from '@/components/shared/ConfirmDialog';
import SearchableSelect from '@potta/components/searchableSelect';
import { StatusBadge } from '../../../../_shared/states';
import useGetAllProducts from '../../_hooks/useGetAllProducts';
import type { Product } from '../../_utils/types';
import { FIELD_INPUT } from '@/lib/field-styles';
import { FieldHint } from '../fields/ItemFormFields';
import { RowActionMenu } from '@/components/row-action-menu';

export const inputClass = `mt-2 ${FIELD_INPUT}`;

export const panelClass =
  'space-y-4 rounded-[2px] border border-black/[0.08] bg-white p-4 shadow-[0_1px_2px_rgba(0,0,0,0.04)] md:p-5';

const STATUS_TONE: Record<string, 'success' | 'warning' | 'danger' | 'neutral'> = {
  PENDING: 'warning',
  PROCESSED: 'success',
  APPROVED: 'success',
  REJECTED: 'danger',
  CANCELLED: 'neutral',
};

const STATUS_LABEL: Record<string, string> = {
  PENDING: 'Pending',
  PROCESSED: 'Processed',
  APPROVED: 'Applied',
  REJECTED: 'Rejected',
  CANCELLED: 'Cancelled',
};

export const MovementStatus = ({ status }: { status: string }) => (
  <StatusBadge tone={STATUS_TONE[status] ?? 'neutral'}>{STATUS_LABEL[status] ?? status}</StatusBadge>
);

export const ItemCell = ({ product }: { product?: { name?: string; sku?: string | null } | null }) => (
  <div className="min-w-0">
    <p className="truncate font-medium text-foreground">{product?.name ?? 'Deleted item'}</p>
    {product?.sku && <p className="text-xs text-muted-foreground">{product.sku}</p>}
  </div>
);

/** Search box plus status filter; `extra` holds additional filters. */
export const MovementFilters = ({
  search,
  onSearch,
  status,
  onStatus,
  statusOptions,
  extra,
}: {
  search: string;
  onSearch: (v: string) => void;
  status: string;
  onStatus: (v: string) => void;
  statusOptions: { value: string; label: string }[];
  extra?: ReactNode;
}) => (
  <>
    <input
      className={`${FIELD_INPUT} max-w-xs`}
      placeholder="Search item name or SKU"
      value={search}
      onChange={(e) => onSearch(e.target.value)}
    />
    <div className="w-44">
      <Select
        bg="bg-white"
        options={[{ value: '', label: 'All statuses' }, ...statusOptions]}
        selectedValue={status}
        onChange={onStatus}
        placeholder="All statuses"
      />
    </div>
    {extra}
  </>
);

/** Item picker for movement forms; shows on-hand stock once an item is chosen. */
export const StockItemPicker = ({
  product,
  onChange,
  label,
  hint,
}: {
  product: Product | null;
  onChange: (p: Product | null) => void;
  label: string;
  hint?: string;
}) => {
  const { data } = useGetAllProducts({ limit: 100, page: 1 });
  const stocked = (data?.data ?? []).filter((p) => p.type !== 'NON_INVENTORY');
  return (
    <div>
      <SearchableSelect
        label={label}
        options={stocked.map((p) => ({ value: p.uuid, label: p.sku ? `${p.name} (${p.sku})` : p.name }))}
        selectedValue={product?.uuid ?? ''}
        onChange={(value: string) => onChange(stocked.find((p) => p.uuid === value) ?? null)}
      />
      {hint && <FieldHint>{hint}</FieldHint>}
    </div>
  );
};

export const StockFacts = ({ facts }: { facts: { label: string; value: ReactNode }[] }) => (
  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 rounded-[2px] bg-brand-subtle/50 p-3 text-sm">
    {facts.map((f) => (
      <div key={f.label}>
        <p className="text-xs text-muted-foreground">{f.label}</p>
        <p className="font-medium tabular-nums">{f.value}</p>
      </div>
    ))}
  </div>
);

export const ConfirmDialog = ({
  open,
  title,
  description,
  confirmText,
  danger,
  loading,
  onConfirm,
  onClose,
}: {
  open: boolean;
  title: string;
  description: ReactNode;
  confirmText: string;
  danger?: boolean;
  loading?: boolean;
  onConfirm: () => void;
  onClose: () => void;
}) => (
  <SharedConfirmDialog
    open={open}
    onOpenChange={(next) => {
      if (!next) onClose();
    }}
    title={title}
    description={description}
    confirmText={confirmText}
    destructive={!!danger}
    isLoading={loading}
    onConfirm={onConfirm}
  />
);

export const RowActions = ({
  pending,
  primaryLabel,
  onPrimary,
  onReject,
}: {
  pending: boolean;
  primaryLabel: string;
  onPrimary: () => void;
  onReject: () => void;
}) =>
  pending ? (
    <RowActionMenu
      label="Movement actions"
      items={[
        { label: primaryLabel, onSelect: onPrimary },
        { label: 'Reject', destructive: true, onSelect: onReject },
      ]}
    />
  ) : (
    <span className="block text-right text-xs text-muted-foreground">—</span>
  );
