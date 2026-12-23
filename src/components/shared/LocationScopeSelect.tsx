'use client';

import { useCan } from '@/components/auth/can';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/shadcn/select';
import { FIELD_INPUT } from '@/lib/field-styles';
import type { ReportScopeMode } from '@/lib/reports-catalog';
import { cn } from '@/lib/utils';

/** Current location or all of them. Hidden from users who may only see their own location. */
export function LocationScopeSelect({
  value,
  onChange,
  className,
}: {
  value: ReportScopeMode;
  onChange: (value: ReportScopeMode) => void;
  className?: string;
}) {
  const { canAccess } = useCan();
  if (!canAccess('Report', 'view-organization')) return null;

  return (
    <Select value={value} onValueChange={(v) => onChange(v as ReportScopeMode)}>
      <SelectTrigger aria-label="Locations shown" className={cn(FIELD_INPUT, 'w-[170px]', className)}>
        <SelectValue />
      </SelectTrigger>
      <SelectContent>
        <SelectItem value="branch">This location</SelectItem>
        <SelectItem value="organization">All locations</SelectItem>
      </SelectContent>
    </Select>
  );
}
