'use client';
import { useState, type ReactNode } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { Plus } from 'lucide-react';
import { catalogApi } from '../pos/inventory/_utils/api';
import Button from '@potta/components/button';
import Input from '@potta/components/input';
import {
  Sheet,
  SheetContent,
  SheetFooter,
  SheetHeader,
  SheetTitle,
} from '@potta/components/ui/sheet';
import { EmptyState, ListToolbar } from '../_shared/states';
import { PanelCard, PanelCardContent } from '@/components/ui/panel-card';
import { RowsSkeleton } from '@/components/skeletons/blocks';

export function CatalogList({
  queryKey,
  loader,
  render,
  empty,
}: {
  queryKey: string;
  loader: () => Promise<any>;
  render: (row: any) => ReactNode;
  empty: string;
}) {
  const { data, isLoading } = useQuery({ queryKey: [queryKey], queryFn: loader });
  const rows = Array.isArray(data) ? data : data?.data ?? [];
  if (isLoading) {
    return (
      <PanelCard>
        <PanelCardContent className="p-4">
          <RowsSkeleton sub className="px-0" />
        </PanelCardContent>
      </PanelCard>
    );
  }
  if (!rows.length) {
    return <EmptyState title={empty} />;
  }
  return (
    <PanelCard>
      <PanelCardContent className="space-y-2 p-4">{rows.map(render)}</PanelCardContent>
    </PanelCard>
  );
}

function CatalogCreateSheet({
  open,
  onClose,
  title,
  children,
  onSubmit,
  pending,
  submitLabel,
}: {
  open: boolean;
  onClose: () => void;
  title: string;
  children: ReactNode;
  onSubmit: () => void;
  pending: boolean;
  submitLabel: string;
}) {
  return (
    <Sheet open={open} onOpenChange={(value) => !value && onClose()}>
      <SheetContent side="right" className="flex h-full w-full flex-col bg-white p-0">
        <SheetHeader className="border-b border-black/10 bg-white px-6 py-5">
          <SheetTitle>{title}</SheetTitle>
        </SheetHeader>
        <form
          className="flex flex-1 flex-col"
          onSubmit={(e) => {
            e.preventDefault();
            onSubmit();
          }}
        >
          <div className="flex-1 space-y-4 overflow-y-auto px-6 py-5">{children}</div>
          <SheetFooter className="mt-0 flex justify-end gap-2 border-t border-black/10 px-6 py-4">
            <Button text="Cancel" type="button" theme="gray" color onClick={onClose} />
            <Button text={submitLabel} type="submit" isLoading={pending} disabled={pending} />
          </SheetFooter>
        </form>
      </SheetContent>
    </Sheet>
  );
}

export function AttributeCreateForm() {
  const client = useQueryClient();
  const [open, setOpen] = useState(false);
  const [name, setName] = useState('');
  const [options, setOptions] = useState('');

  const reset = () => {
    setName('');
    setOptions('');
  };

  const close = () => {
    setOpen(false);
    reset();
  };

  const mutation = useMutation({
    mutationFn: () =>
      catalogApi.createLabel({
        name: name.trim(),
        options: options
          .split(',')
          .map((o) => o.trim())
          .filter(Boolean),
      }),
    onSuccess: () => {
      toast.success(`Attribute "${name.trim()}" created`);
      close();
      client.invalidateQueries({ queryKey: ['product-labels'] });
    },
    onError: (e: any) => toast.error(e?.response?.data?.message || 'Could not create the attribute'),
  });

  return (
    <>
      <ListToolbar
        className="mb-4"
        actions={
          <Button
            text="Add attribute"
            type="button"
            icon={<Plus className="h-4 w-4" />}
            onClick={() => setOpen(true)}
          />
        }
      />
      <CatalogCreateSheet
        open={open}
        onClose={close}
        title="Add attribute"
        pending={mutation.isPending}
        submitLabel={mutation.isPending ? 'Saving…' : 'Add attribute'}
        onSubmit={() => {
          if (!name.trim()) return toast.error('Attribute name is required');
          mutation.mutate();
        }}
      >
        <Input
          type="text"
          name="name"
          label="Name"
          required
          placeholder="e.g. Size"
          value={name}
          onchange={(e) => setName(e.target.value)}
        outlined />
        <Input
          type="text"
          name="options"
          label="Options"
          placeholder="Comma separated, e.g. S, M, L"
          value={options}
          onchange={(e) => setOptions(e.target.value)}
        outlined />
      </CatalogCreateSheet>
    </>
  );
}

export function UnitCreateForm() {
  const client = useQueryClient();
  const [open, setOpen] = useState(false);
  const [name, setName] = useState('');
  const [symbol, setSymbol] = useState('');
  const [factor, setFactor] = useState('1');

  const reset = () => {
    setName('');
    setSymbol('');
    setFactor('1');
  };

  const close = () => {
    setOpen(false);
    reset();
  };

  const mutation = useMutation({
    mutationFn: () =>
      catalogApi.createUnit({
        name: name.trim(),
        symbol: symbol.trim() || name.trim(),
        factor: Number(factor) || 1,
      }),
    onSuccess: () => {
      toast.success(`Unit "${name.trim()}" created`);
      close();
      client.invalidateQueries({ queryKey: ['units'] });
    },
    onError: (e: any) => toast.error(e?.response?.data?.message || 'Could not create the unit'),
  });

  return (
    <>
      <ListToolbar
        className="mb-4"
        actions={
          <Button
            text="Add unit"
            type="button"
            icon={<Plus className="h-4 w-4" />}
            onClick={() => setOpen(true)}
          />
        }
      />
      <CatalogCreateSheet
        open={open}
        onClose={close}
        title="Add unit"
        pending={mutation.isPending}
        submitLabel={mutation.isPending ? 'Saving…' : 'Add unit'}
        onSubmit={() => {
          if (!name.trim()) return toast.error('Unit name is required');
          mutation.mutate();
        }}
      >
        <Input
          type="text"
          name="name"
          label="Name"
          required
          placeholder="e.g. Carton"
          value={name}
          onchange={(e) => setName(e.target.value)}
        outlined />
        <Input
          type="text"
          name="symbol"
          label="Symbol"
          placeholder="e.g. ctn"
          value={symbol}
          onchange={(e) => setSymbol(e.target.value)}
        outlined />
        <Input
          type="number"
          name="factor"
          label="Factor"
          min={0}
          placeholder="1"
          value={factor}
          onchange={(e) => setFactor(e.target.value)}
        outlined />
      </CatalogCreateSheet>
    </>
  );
}

export function ModifierCreateForm() {
  const client = useQueryClient();
  const [open, setOpen] = useState(false);
  const [name, setName] = useState('');
  const [price, setPrice] = useState('');

  const reset = () => {
    setName('');
    setPrice('');
  };

  const close = () => {
    setOpen(false);
    reset();
  };

  const mutation = useMutation({
    mutationFn: () => catalogApi.createModifier({ name: name.trim(), price: Number(price) || 0 }),
    onSuccess: () => {
      toast.success(`Modifier "${name.trim()}" created`);
      close();
      client.invalidateQueries({ queryKey: ['product-modifiers'] });
    },
    onError: (e: any) => toast.error(e?.response?.data?.message || 'Could not create the modifier'),
  });

  return (
    <>
      <ListToolbar
        className="mb-4"
        actions={
          <Button
            text="Add modifier"
            type="button"
            icon={<Plus className="h-4 w-4" />}
            onClick={() => setOpen(true)}
          />
        }
      />
      <CatalogCreateSheet
        open={open}
        onClose={close}
        title="Add modifier"
        pending={mutation.isPending}
        submitLabel={mutation.isPending ? 'Saving…' : 'Add modifier'}
        onSubmit={() => {
          if (!name.trim()) return toast.error('Modifier name is required');
          mutation.mutate();
        }}
      >
        <Input
          type="text"
          name="name"
          label="Name"
          required
          placeholder="e.g. Gift wrap"
          value={name}
          onchange={(e) => setName(e.target.value)}
        outlined />
        <Input
          type="number"
          name="price"
          label="Price"
          min={0}
          placeholder="0"
          value={price}
          onchange={(e) => setPrice(e.target.value)}
        outlined />
      </CatalogCreateSheet>
    </>
  );
}

export const loadLabels = () => catalogApi.labels();
export const loadUnits = () => catalogApi.units();
export const loadModifiers = () => catalogApi.modifiers();
