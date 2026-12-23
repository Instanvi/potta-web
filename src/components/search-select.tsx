'use client';

import type { ReactNode } from 'react';
import { Combobox, type ComboboxProps } from '@/components/ui/combobox';
import { FIELD_LABEL } from '@/lib/field-styles';

export interface Option {
  label: string;
  value: string | number;
}

interface SearchSelectProps extends Omit<ComboboxProps, 'options' | 'value' | 'onChange' | 'loadOptions' | 'invalid'> {
  label?: ReactNode;
  options?: Option[];
  value?: Option | null;
  onChange?: (option: Option | null) => void;
  required?: boolean;
  error?: string;
}

/** Labelled searchable dropdown that works with the whole option. */
export default function SearchSelect({ label, options = [], value, onChange, required, error, ...props }: SearchSelectProps) {
  // The list may not hold the current choice (yet), so it is added.
  const list = value && !options.some((o) => o.value === value.value) ? [value, ...options] : options;
  return (
    <div className="w-full min-w-0 space-y-1">
      {label ? (
        <span className={FIELD_LABEL}>
          {label} {required ? <span className="text-red-500">*</span> : null}
        </span>
      ) : null}
      <Combobox
        aria-label={typeof label === 'string' ? label : props.placeholder}
        {...props}
        options={list.map((o) => ({ value: String(o.value), label: o.label }))}
        value={value ? String(value.value) : null}
        onChange={(option) => onChange?.(option ? (list.find((o) => String(o.value) === option.value) ?? null) : null)}
        invalid={!!error}
      />
      {error ? <p className="mt-1 text-sm text-red-500">{error}</p> : null}
    </div>
  );
}
