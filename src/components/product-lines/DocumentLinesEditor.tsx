'use client';

import { useLayoutEffect, useMemo, useRef, useState } from 'react';
import { Command as CommandPrimitive } from 'cmdk';
import { CaretDown, Plus, Trash } from '@phosphor-icons/react';
import { Button } from '@potta/components/shadcn/button';
import { Command, CommandGroup, CommandItem, CommandList } from '@potta/components/shadcn/command';
import { Popover, PopoverAnchor, PopoverContent } from '@potta/components/shadcn/popover';
import useGetAllProducts from '@potta/app/(routes)/pos/inventory/_hooks/useGetAllProducts';
import { productApi } from '@potta/app/(routes)/pos/inventory/_utils/api';
import type { Product } from '@potta/app/(routes)/pos/inventory/_utils/types';
import { isStockTracked } from '@potta/app/(routes)/pos/utils/sale';
import { priceCatalogSelection } from '@/lib/catalog-price';
import { FIELD_INPUT } from '@/lib/field-styles';
import { cn } from '@potta/lib/utils';

export type DocumentLine = {
  productId?: string;
  description: string;
  quantity: number;
  unitPrice: number;
  taxRate: number;
  discountAmount?: number;
  orderedQuantity?: number;
  variationId?: string;
  packagePriceId?: string;
  unitId?: string;
  modifierIds?: string[];
  discountRate?: number;
};

export const DEFAULT_LINE_TAX_RATE = 19.25;

/** Options belong to one product: another choice on the line starts without them. */
const NO_OPTIONS = {
  variationId: undefined,
  packagePriceId: undefined,
  unitId: undefined,
  modifierIds: undefined,
} satisfies Partial<DocumentLine>;

export const emptyDocumentLine = (taxRate = DEFAULT_LINE_TAX_RATE): DocumentLine => ({
  description: '',
  quantity: 1,
  unitPrice: 0,
  taxRate,
  discountAmount: 0,
});

function lineAmount(line: DocumentLine) {
  const qty = Number(line.quantity) || 0;
  const price = Number(line.unitPrice) || 0;
  const tax = Number(line.taxRate) || 0;
  const discount = (Number(line.discountAmount) || 0) + (qty * price * (Number(line.discountRate) || 0)) / 100;
  const net = Math.max(0, qty * price - discount);
  return net + (net * tax) / 100;
}

export function productStockOnHand(product: Product): number {
  return Number(product.stockTotal ?? product.inventoryLevel ?? 0);
}

/** Services always; stocked items only when there are some left. */
export function isProductAvailableForSale(product: Product): boolean {
  if (!isStockTracked(product)) return true;
  return productStockOnHand(product) > 0;
}

/** Item, quantity, price, tax, total, remove. One row when there is room, a card when there is not. */
const COLUMNS = 'form-md:grid-cols-[minmax(0,1fr)_4.5rem_6.5rem_4.5rem_6.5rem_2rem]';

const figure = (n: number) => n.toLocaleString('en-US', { maximumFractionDigits: 2 });

/**
 * The name of an item. Typing gives a free text line; choosing from the list gives a product with its
 * price and tax. The name of a chosen product can still be changed.
 */
function ItemCell({
  line,
  products,
  loading,
  startOpen,
  onText,
  onPick,
}: {
  line: DocumentLine;
  products: Product[];
  loading: boolean;
  startOpen: boolean;
  onText: (text: string) => void;
  onPick: (product: Product) => void;
}) {
  const [open, setOpen] = useState(startOpen);
  // Only what is typed narrows the list. Opening it on a finished line shows everything.
  const [typed, setTyped] = useState('');
  const box = useRef<HTMLDivElement>(null);

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <Command shouldFilter={Boolean(typed.trim())} className="h-auto overflow-visible bg-transparent">
        <PopoverAnchor asChild>
          <div ref={box} className="relative">
            <CommandPrimitive.Input
              autoFocus={startOpen}
              value={line.description}
              onValueChange={(text) => {
                setTyped(text);
                onText(text);
                setOpen(true);
              }}
              onKeyDown={(event) => {
                if (event.key === 'Escape' && open) event.stopPropagation();
                if (event.key === 'Tab') setOpen(false);
                if (event.key === 'Enter') {
                  event.preventDefault(); // not a reason to save the document
                  if (!open) event.stopPropagation();
                }
              }}
              aria-label="Item"
              placeholder={loading ? 'Loading products…' : 'Type an item or choose a product'}
              className={cn(FIELD_INPUT, 'pr-9')}
            />
            <button
              type="button"
              tabIndex={-1}
              aria-label="Choose a product"
              onMouseDown={(event) => event.preventDefault()}
              onClick={() => {
                setTyped('');
                setOpen((was) => !was);
              }}
              className="absolute inset-y-0 right-0 flex w-9 items-center justify-center text-muted-foreground hover:text-foreground"
            >
              <CaretDown size={14} />
            </button>
          </div>
        </PopoverAnchor>
        <PopoverContent
          align="start"
          className="w-[max(18rem,var(--radix-popover-trigger-width))] p-0"
          // Keeps the cursor in the field, so the list stays as it is until the click is done.
          onMouseDown={(event) => event.preventDefault()}
          onOpenAutoFocus={(event) => event.preventDefault()}
          onCloseAutoFocus={(event) => event.preventDefault()}
          onInteractOutside={(event) => {
            if (box.current?.contains(event.target as Node)) event.preventDefault();
          }}
        >
          <CommandList className="max-h-64">
            <CommandGroup>
              {products.map((product) => {
                const tracked = isStockTracked(product);
                const stock = productStockOnHand(product);
                return (
                  <CommandItem
                    key={product.uuid}
                    value={product.uuid}
                    keywords={[product.name, String(product.sku ?? '')]}
                    onSelect={() => {
                      onPick(product);
                      setOpen(false);
                      setTyped('');
                    }}
                    className="gap-3"
                  >
                    <span className="min-w-0 flex-1 truncate">{product.name}</span>
                    <span className={cn('shrink-0 text-xs tabular-nums', tracked && stock <= 0 ? 'text-destructive' : 'text-muted-foreground')}>
                      {tracked ? `${figure(stock)} in stock` : 'Service'}
                    </span>
                  </CommandItem>
                );
              })}
            </CommandGroup>
            {!products.length && !loading ? <p className="px-3 py-3 text-sm text-muted-foreground">No products yet.</p> : null}
          </CommandList>
          <div className="flex items-center justify-between gap-3 border-t border-black/[0.06] px-3 py-2 text-xs text-muted-foreground">
            <span className="min-w-0 truncate">{typed.trim() ? `Press Tab to keep “${typed.trim()}”` : 'Or type any text'}</span>
            <a href="/inventory" target="_blank" rel="noreferrer" className="shrink-0 font-medium text-primary hover:underline">
              + New product
            </a>
          </div>
        </PopoverContent>
      </Command>
    </Popover>
  );
}

/** A number that can be emptied while typing and shows thousands when you leave it. */
function NumberCell({
  label,
  value,
  onChange,
  onEnter,
  invalid,
}: {
  label: string;
  value: number;
  onChange: (value: number) => void;
  onEnter: () => void;
  invalid?: boolean;
}) {
  const [draft, setDraft] = useState<string | null>(null);
  const field = useRef<HTMLInputElement>(null);
  const editing = draft !== null;
  // Before anything can be typed: selecting any later could swallow the first digit.
  useLayoutEffect(() => {
    if (editing) field.current?.select();
  }, [editing]);

  return (
    <input
      ref={field}
      type="text"
      inputMode="decimal"
      aria-label={label}
      aria-invalid={invalid || undefined}
      value={draft ?? value.toLocaleString('en-US', { maximumFractionDigits: 4 })}
      onMouseDown={(event) => {
        if (document.activeElement === event.currentTarget) return;
        event.preventDefault(); // the click would undo the selection
        event.currentTarget.focus();
      }}
      onFocus={() => setDraft(value ? String(value) : '')}
      onChange={(event) => {
        const text = event.target.value.replace(',', '.').replace(/\s/g, '');
        if (!/^\d*\.?\d*$/.test(text)) return;
        setDraft(text);
        onChange(Number(text) || 0);
      }}
      onBlur={() => setDraft(null)}
      onKeyDown={(event) => {
        if (event.key !== 'Enter') return;
        event.preventDefault(); // not a reason to save the document
        onEnter();
      }}
      className={cn(FIELD_INPUT, 'px-2 tabular-nums form-md:text-right', invalid && 'border-destructive')}
    />
  );
}

/** The items of every document: invoices, bills, orders, estimates, receipts and credit notes. */
export function DocumentLinesEditor({
  lines,
  onChange,
  confirmQuantities = false,
  buying = false,
  defaultTaxRate = DEFAULT_LINE_TAX_RATE,
  className,
}: {
  lines: DocumentLine[];
  onChange: (next: DocumentLine[]) => void;
  confirmQuantities?: boolean;
  /** Bills and orders to suppliers: any product, in any quantity, whatever is in stock. */
  buying?: boolean;
  defaultTaxRate?: number;
  className?: string;
}) {
  const { data, isLoading } = useGetAllProducts({ page: 1, limit: 200 });
  const all: Product[] = useMemo(() => data?.data ?? [], [data?.data]);
  const products = useMemo(() => (buying ? all : all.filter(isProductAvailableForSale)), [all, buying]);
  const stockById = useMemo(
    () => new Map(all.map((p) => [p.uuid, { stock: productStockOnHand(p), tracked: isStockTracked(p) }])),
    [all],
  );
  /** The row that was just added opens its list, so typing can start at once. */
  const [added, setAdded] = useState(-1);

  // A chosen product is looked up first; what was typed meanwhile must not be lost.
  const latest = useRef(lines);
  useLayoutEffect(() => {
    latest.current = lines;
  }, [lines]);

  const setLine = (index: number, patch: Partial<DocumentLine>) => {
    onChange(latest.current.map((line, i) => (i === index ? { ...line, ...patch } : line)));
  };

  const pickProduct = async (index: number, product: Product) => {
    let detail: Product = product;
    try {
      detail = await productApi.getOne(product.uuid);
    } catch {
      /* the row of the list is enough */
    }
    const priced = priceCatalogSelection({ product: detail, variation: null, packagePrice: null, unit: null, modifiers: [] });
    const quantity = Math.max(1, Number(latest.current[index]?.quantity) || 1);
    setLine(index, {
      ...NO_OPTIONS,
      productId: detail.uuid,
      description: detail.name,
      unitPrice: priced.unitPrice,
      taxRate: Number(detail.tax?.rate ?? defaultTaxRate),
      quantity: !buying && isStockTracked(detail) ? Math.min(quantity, productStockOnHand(detail)) : quantity,
    });
  };

  const addLine = () => {
    setAdded(lines.length);
    onChange([...lines, emptyDocumentLine(defaultTaxRate)]);
  };

  return (
    <div className={cn('overflow-hidden rounded-[2px] border border-black/[0.08] bg-white', className)}>
      {lines.length > 0 ? (
        <>
          <div aria-hidden className={cn('hidden gap-2 bg-table-head px-3 py-2.5 text-xs text-muted-foreground form-md:grid', COLUMNS)}>
            <span>Item</span>
            <span className="text-right">{confirmQuantities ? 'Received' : 'Qty'}</span>
            <span className="text-right">Price</span>
            <span className="text-right">Tax %</span>
            <span className="text-right">Total</span>
            <span />
          </div>
          <ul className="divide-y divide-black/[0.06]">
            {lines.map((line, index) => {
              const stock = line.productId ? stockById.get(line.productId) : undefined;
              const most = !buying && stock?.tracked ? stock.stock : Infinity;
              const note = [
                stock?.tracked ? `${figure(stock.stock)} in stock` : null,
                confirmQuantities && line.orderedQuantity != null ? `${figure(line.orderedQuantity)} ordered` : null,
              ].filter(Boolean);
              return (
                <li key={`line-${index}`} className={cn('grid grid-cols-3 gap-2 px-3 py-2.5 form-md:items-start', COLUMNS)}>
                  <div className="col-span-3 min-w-0 form-md:col-span-1">
                    <ItemCell
                      line={line}
                      products={products}
                      loading={isLoading}
                      startOpen={added === index}
                      onText={(description) => setLine(index, { description, ...(description ? {} : { ...NO_OPTIONS, productId: undefined }) })}
                      onPick={(product) => void pickProduct(index, product)}
                    />
                    {note.length ? (
                      <p className={cn('mt-1 text-[11px]', line.quantity >= most ? 'text-[#B45309]' : 'text-muted-foreground')}>{note.join(' · ')}</p>
                    ) : null}
                  </div>
                  {(
                    [
                      ['Qty', line.quantity, (quantity: number) => setLine(index, { quantity: Math.min(quantity, most) })],
                      ['Price', line.unitPrice, (unitPrice: number) => setLine(index, { unitPrice })],
                      ['Tax %', line.taxRate, (taxRate: number) => setLine(index, { taxRate: Math.min(taxRate, 100) })],
                    ] as const
                  ).map(([label, value, change]) => (
                    <label key={label} className="block min-w-0">
                      <span className="mb-1 block text-xs text-muted-foreground form-md:hidden">{label}</span>
                      <NumberCell label={label} value={value} onChange={change} onEnter={addLine} invalid={label === 'Qty' && !value} />
                    </label>
                  ))}
                  <p className="col-span-2 flex h-10 items-center text-sm font-medium tabular-nums form-md:col-span-1 form-md:justify-end">
                    <span className="mr-2 text-xs font-normal text-muted-foreground form-md:hidden">Total</span>
                    {figure(lineAmount(line))}
                  </p>
                  <button
                    type="button"
                    onClick={() => {
                      setAdded(-1);
                      onChange(lines.filter((_, i) => i !== index));
                    }}
                    aria-label={`Remove ${line.description || 'line'}`}
                    className="ml-auto flex h-10 w-8 items-center justify-center rounded-[2px] text-muted-foreground hover:bg-destructive/10 hover:text-destructive"
                  >
                    <Trash size={16} />
                  </button>
                </li>
              );
            })}
          </ul>
        </>
      ) : null}
      <Button
        type="button"
        variant="ghost"
        onClick={addLine}
        className={cn(
          'w-full justify-start rounded-none px-3 text-primary hover:bg-brand-subtle hover:text-primary',
          lines.length ? 'h-10 border-t border-black/[0.06]' : 'h-20 justify-center',
        )}
      >
        <Plus size={16} weight="bold" />
        {lines.length ? 'Add line' : 'Add the first item'}
      </Button>
    </div>
  );
}
