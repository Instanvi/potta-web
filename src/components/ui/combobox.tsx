'use client';

import { useEffect, useRef, useState } from 'react';
import { CaretDown, Check, X } from '@phosphor-icons/react';
import {
  Command,
  CommandEmpty,
  CommandInput,
  CommandItem,
  CommandList,
} from '@/components/shadcn/command';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/shadcn/popover';
import { AppSpinner } from '@/components/ui/loaders';
import { FIELD_SELECT } from '@/lib/field-styles';
import { OVERLAY_ITEM } from '@/lib/overlay-styles';
import { cn } from '@/lib/utils';

export interface ComboboxOption {
  value: string;
  label: string;
}

export interface ComboboxProps {
  options: ComboboxOption[];
  value?: string | null;
  /** Called with null when the choice is cleared. */
  onChange: (option: ComboboxOption | null) => void;
  placeholder?: string;
  searchPlaceholder?: string;
  isDisabled?: boolean;
  isLoading?: boolean;
  isSearchable?: boolean;
  isClearable?: boolean;
  /** Tells the screen what is typed, for lists the screen loads itself. */
  onInputChange?: (input: string) => void;
  /** Loads the options for what is typed. */
  loadOptions?: (input: string) => Promise<ComboboxOption[]>;
  minInputLength?: number;
  invalid?: boolean;
  id?: string;
  name?: string;
  className?: string;
  'aria-label'?: string;
}

const SEARCH_DELAY = 300;

/** Dropdown with a search box: the one to use when a list is long or loaded while typing. */
export function Combobox({
  options,
  value,
  onChange,
  placeholder = 'Select…',
  searchPlaceholder = 'Search…',
  isDisabled = false,
  isLoading = false,
  isSearchable = true,
  isClearable = true,
  onInputChange,
  loadOptions,
  minInputLength = 0,
  invalid = false,
  id,
  name,
  className,
  'aria-label': ariaLabel,
}: ComboboxProps) {
  const [open, setOpen] = useState(false);
  const [input, setInput] = useState('');
  const [found, setFound] = useState<ComboboxOption[] | null>(null);
  const [searching, setSearching] = useState(false);
  const [failed, setFailed] = useState(false);
  /** The last choice, whose label must stay when a new search no longer contains it. */
  const [picked, setPicked] = useState<ComboboxOption | null>(null);
  const load = useRef(loadOptions);
  load.current = loadOptions;

  const canSearch = input.length >= minInputLength;

  useEffect(() => {
    if (!open || !load.current || !input || !canSearch) {
      setFound(null);
      setSearching(false);
      return;
    }
    let stale = false;
    setSearching(true);
    const timer = setTimeout(async () => {
      try {
        const result = await load.current!(input);
        if (!stale) {
          setFound(result);
          setFailed(false);
        }
      } catch {
        if (!stale) setFailed(true);
      } finally {
        if (!stale) setSearching(false);
      }
    }, SEARCH_DELAY);
    return () => {
      stale = true;
      clearTimeout(timer);
    };
  }, [input, open, canSearch]);

  const search = (next: string) => {
    setInput(next);
    onInputChange?.(next);
  };

  const changeOpen = (next: boolean) => {
    setOpen(next);
    if (!next && input) search('');
  };

  const choose = (option: ComboboxOption | null) => {
    setPicked(option);
    onChange(option);
    changeOpen(false);
  };

  const list = found ?? options;
  // A list that is loaded while typing is already filtered.
  const filtersItself = !loadOptions && !onInputChange;
  const needle = input.trim().toLowerCase();
  const shown =
    filtersItself && needle
      ? list.filter((option) => String(option.label).toLowerCase().includes(needle))
      : list;
  const selected = value
    ? (options.find((option) => option.value === value) ??
      (picked?.value === value ? picked : undefined))
    : undefined;
  const busy = isLoading || searching;
  const emptyText = busy
    ? 'Loading…'
    : !filtersItself && !input && !options.length
      ? 'Type to search'
      : failed
        ? 'Could not load the list. Try again.'
        : canSearch
          ? 'Nothing found'
          : `Type ${minInputLength} or more characters`;

  return (
    // Modal, so the list also scrolls when it opens from a panel.
    <Popover open={open} onOpenChange={changeOpen} modal>
      <div className={cn('relative w-full min-w-0', className)}>
        <PopoverTrigger asChild>
          <button
            type="button"
            id={id}
            name={name}
            role="combobox"
            aria-expanded={open}
            aria-label={ariaLabel}
            aria-invalid={invalid || undefined}
            disabled={isDisabled}
            className={cn(
              FIELD_SELECT,
              'gap-2 text-left aria-[invalid]:border-destructive',
            )}
          >
            <span
              className={cn(
                'min-w-0 flex-1 truncate leading-normal',
                !selected && 'text-black/35',
                isClearable && selected && !isDisabled && 'mr-6',
              )}
            >
              {selected?.label ?? placeholder}
            </span>
            {isLoading ? <AppSpinner size={14} /> : <CaretDown size={14} className="shrink-0 opacity-50" />}
          </button>
        </PopoverTrigger>
        {isClearable && selected && !isDisabled ? (
          <button
            type="button"
            aria-label="Clear"
            onClick={() => choose(null)}
            className="absolute right-8 top-1/2 flex size-6 -translate-y-1/2 items-center justify-center rounded-[2px] text-muted-foreground hover:bg-accent hover:text-foreground"
          >
            <X size={12} />
          </button>
        ) : null}
      </div>
      <PopoverContent
        align="start"
        className="w-[var(--radix-popover-trigger-width)] min-w-[min(16rem,calc(100vw-2rem))] p-0"
      >
        <Command shouldFilter={false}>
          {isSearchable ? (
            <CommandInput value={input} onValueChange={search} placeholder={searchPlaceholder} />
          ) : null}
          <CommandList className="max-h-[min(18rem,var(--radix-popover-content-available-height))] p-1">
            {shown.length === 0 ? (
              <CommandEmpty className="px-3 py-6 text-center text-sm text-muted-foreground">
                {emptyText}
              </CommandEmpty>
            ) : null}
            {shown.map((option) => (
              <CommandItem
                key={option.value}
                value={option.value}
                onSelect={() => choose(option)}
                className={cn(OVERLAY_ITEM, 'cursor-pointer gap-2')}
              >
                <span className="min-w-0 flex-1 break-words">{option.label}</span>
                {option.value === value ? <Check className="text-primary" /> : null}
              </CommandItem>
            ))}
          </CommandList>
        </Command>
      </PopoverContent>
    </Popover>
  );
}
