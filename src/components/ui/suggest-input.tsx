'use client';

import { useId, useState, type KeyboardEvent } from 'react';
import { Popover, PopoverAnchor, PopoverContent } from '@/components/shadcn/popover';
import { FIELD_INPUT } from '@/lib/field-styles';
import { OVERLAY_ITEM } from '@/lib/overlay-styles';
import { cn } from '@/lib/utils';

const MOST_SHOWN = 8;

/** A text field that suggests known values. Any other text is allowed; use a dropdown when it is not. */
export function SuggestInput({
  value,
  onChange,
  suggestions,
  className,
  ...input
}: {
  value: string;
  onChange: (value: string) => void;
  suggestions: string[];
  className?: string;
  placeholder?: string;
  maxLength?: number;
  id?: string;
}) {
  const listId = useId();
  const [open, setOpen] = useState(false);
  /** -1: nothing is highlighted, so Enter keeps the text as it was typed. */
  const [active, setActive] = useState(-1);
  const typed = value.trim().toLowerCase();
  const shown = [...new Set(suggestions)].filter((s) => s && s.toLowerCase().includes(typed) && s !== value).slice(0, MOST_SHOWN);
  const isOpen = open && shown.length > 0;

  const choose = (suggestion: string) => {
    onChange(suggestion);
    setOpen(false);
    setActive(-1);
  };
  const onKeyDown = (e: KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
      if (!shown.length) return;
      e.preventDefault();
      setOpen(true);
      const step = e.key === 'ArrowDown' ? 1 : -1;
      setActive((i) => (i < 0 && step < 0 ? shown.length - 1 : (i + step + shown.length) % shown.length));
    } else if (e.key === 'Enter' && isOpen && shown[active]) {
      e.preventDefault();
      choose(shown[active]);
    } else if (e.key === 'Escape' && isOpen) {
      // Closes the list only, not the panel around it.
      e.preventDefault();
      e.stopPropagation();
      setOpen(false);
    }
  };

  return (
    <Popover open={isOpen} onOpenChange={setOpen}>
      <PopoverAnchor asChild>
        <input
          {...input}
          type="text"
          role="combobox"
          aria-expanded={isOpen}
          aria-controls={listId}
          aria-autocomplete="list"
          aria-activedescendant={isOpen && active >= 0 ? `${listId}-${active}` : undefined}
          autoComplete="off"
          value={value}
          onChange={(e) => {
            onChange(e.target.value);
            setActive(-1);
            setOpen(true);
          }}
          onFocus={() => setOpen(true)}
          onBlur={() => setOpen(false)}
          onKeyDown={onKeyDown}
          className={cn(FIELD_INPUT, className)}
        />
      </PopoverAnchor>
      <PopoverContent
        align="start"
        className="w-[var(--radix-popover-trigger-width)] p-1"
        onOpenAutoFocus={(e) => e.preventDefault()}
        onCloseAutoFocus={(e) => e.preventDefault()}
      >
        <ul id={listId} role="listbox">
          {shown.map((suggestion, i) => (
            <li
              key={suggestion}
              id={`${listId}-${i}`}
              role="option"
              aria-selected={i === active}
              // Before the field loses focus, which would close the list first.
              onMouseDown={(e) => {
                e.preventDefault();
                choose(suggestion);
              }}
              onMouseEnter={() => setActive(i)}
              className={cn(OVERLAY_ITEM, 'cursor-pointer', i === active && 'bg-accent text-accent-foreground')}
            >
              {suggestion}
            </li>
          ))}
        </ul>
      </PopoverContent>
    </Popover>
  );
}
