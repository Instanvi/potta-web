'use client';

import { useContext, useMemo } from 'react';
import { ContextData } from '@potta/components/providers/DataProvider';
import { documentTotals } from '@/lib/document-totals';
import {
  DocumentLine,
  DocumentLinesEditor,
  DEFAULT_LINE_TAX_RATE,
} from '@potta/components/product-lines/DocumentLinesEditor';
import { DocumentTotals } from '@/components/document-form-layout';

type TableRow = {
  id: number;
  uuid: string;
  productId: string;
  name: string;
  qty: number;
  price: number;
  tax: number;
  variationId?: string | null;
  packagePriceId?: string | null;
  unitId?: string | null;
  modifierIds?: string[];
  discountRate?: number;
  lineKey: string;
  isCustom?: boolean;
};

function rowsToLines(rows: TableRow[]): DocumentLine[] {
  return rows.map((r) => ({
    productId: r.isCustom ? undefined : r.uuid || undefined,
    description: r.name ?? '',
    quantity: Number(r.qty) || 0,
    unitPrice: Number(r.price) || 0,
    taxRate: Number(r.tax) || 0,
    variationId: r.variationId || undefined,
    packagePriceId: r.packagePriceId || undefined,
    unitId: r.unitId || undefined,
    modifierIds: r.modifierIds,
    discountRate: r.discountRate,
  }));
}

function linesToRows(lines: DocumentLine[], prev: TableRow[]): TableRow[] {
  return lines.map((line, index) => {
    const prevRow = prev[index];
    const isCustom = !line.productId;
    const uuid = line.productId || prevRow?.uuid || `custom-${Date.now()}-${index}`;
    const name = line.description || '';
    const lineKey =
      prevRow?.lineKey && prevRow.uuid === uuid
        ? prevRow.lineKey
        : isCustom
          ? `custom-${name}-${line.unitPrice}-${index}`
          : `product-${uuid}-${index}`;
    return {
      id: index + 1,
      uuid,
      productId: isCustom ? '' : (prevRow?.productId || uuid),
      name,
      qty: Number(line.quantity) || 0,
      price: Number(line.unitPrice) || 0,
      tax: Number(line.taxRate) || 0,
      variationId: line.variationId ?? null,
      packagePriceId: line.packagePriceId ?? null,
      unitId: line.unitId ?? null,
      modifierIds: line.modifierIds,
      discountRate: line.discountRate,
      lineKey,
      isCustom,
    };
  });
}

export default function ProductLinesTable({
  showSummary = true,
  buying = false,
}: {
  /** Hide when the parent form already shows totals. */
  showSummary?: boolean;
  /** Orders to suppliers: any product, whatever is in stock. */
  buying?: boolean;
} = {}) {
  const context = useContext(ContextData);
  const rows: TableRow[] = context?.data?.table || [];
  const currency = context?.data?.currency || 'XAF';

  const lines = useMemo(() => rowsToLines(rows), [rows]);

  const persist = (nextLines: DocumentLine[]) => {
    const updated = linesToRows(nextLines, rows);
    context?.setData((prev: { table?: TableRow[] } & Record<string, unknown>) => ({
      ...prev,
      table: updated,
    }));
  };

  return (
    <div className="space-y-5">
      <DocumentLinesEditor
        lines={lines}
        onChange={persist}
        defaultTaxRate={DEFAULT_LINE_TAX_RATE}
        buying={buying}
      />

      {showSummary ? <DocumentTotals {...documentTotals(rows)} currency={currency} /> : null}
    </div>
  );
}

export const catalogLinePayload = (row: TableRow) => ({
  productId: row.isCustom ? undefined : row.uuid,
  variationId: row.variationId || undefined,
  packagePriceId: row.packagePriceId || undefined,
  unitId: row.unitId || undefined,
  modifierIds: row.modifierIds,
  quantity: row.qty,
  unitPrice: row.price,
  description: row.name,
});
