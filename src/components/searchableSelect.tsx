'use client';

import { Combobox, type ComboboxOption, type ComboboxProps } from '@/components/ui/combobox';
import { FIELD_LABEL } from '@/lib/field-styles';
import { cn } from '@/lib/utils';

export type Option = ComboboxOption;

interface SearchableSelectProps extends Omit<ComboboxProps, 'value' | 'onChange' | 'invalid'> {
  label?: string;
  labelClass?: string;
  selectedValue?: string;
  /** Called with an empty string when the choice is cleared. */
  onChange: (value: string) => void;
  required?: boolean;
  error?: string;
}

/** Labelled searchable dropdown that works with the option's value. */
export default function SearchableSelect({
  label,
  labelClass,
  selectedValue,
  onChange,
  required = false,
  error,
  ...props
}: SearchableSelectProps) {
  return (
    <div className="w-full min-w-0 space-y-1">
      {label ? (
        <label className={cn(FIELD_LABEL, labelClass)}>
          {label} {required ? <span className="text-red-500">*</span> : null}
        </label>
      ) : null}
      <Combobox
        aria-label={label ?? props.placeholder}
        {...props}
        value={selectedValue}
        onChange={(option) => onChange(option?.value ?? '')}
        invalid={!!error}
      />
      {error ? <p className="mt-1 text-sm text-red-500">{error}</p> : null}
    </div>
  );
}
