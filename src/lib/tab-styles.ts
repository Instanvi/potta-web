import { cn } from '@/lib/utils';

/** Tab bar as wide as its tabs, not the page; scrolls sideways when the screen is narrower. */
export const TAB_LIST = 'flex w-fit max-w-full self-start overflow-x-auto rounded-md bg-brand-subtle';

export const tabClass = (on: boolean) =>
  cn(
    'flex h-9 shrink-0 items-center gap-2 whitespace-nowrap border-b-2 px-4 text-sm transition-colors',
    on ? 'border-primary font-medium text-primary' : 'border-transparent text-muted-foreground hover:text-primary',
  );
