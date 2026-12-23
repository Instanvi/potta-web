'use client';

import { Suspense, useState } from 'react';
import { usePathname } from 'next/navigation';
import { List } from '@phosphor-icons/react';
import Sidebars from '@potta/app/sidebar';
import { NotificationBell } from '@/components/shell/notification-bell';
import { Sheet, SheetContent, SheetTitle, SheetTrigger } from '@/components/ui/sheet';
import { getActiveModule, getActiveNavItem } from '@/lib/navigation';

/** Top bar on phones: opens the menu as a drawer and names the open page. */
export function MobileBar() {
  const [open, setOpen] = useState(false);
  const pathname = usePathname();
  const activeModule = getActiveModule(pathname);
  const item = activeModule ? getActiveNavItem(pathname, activeModule.items) : null;

  return (
    <header className="flex h-14 shrink-0 items-center gap-2 border-b border-[color:var(--line)] bg-white px-3 md:hidden">
      <Sheet open={open} onOpenChange={setOpen}>
        <SheetTrigger aria-label="Open menu" className="flex size-10 shrink-0 items-center justify-center rounded-md hover:bg-accent">
          <List size={22} />
        </SheetTrigger>
        <SheetContent
          side="left"
          className="gap-0 border-r p-0 sm:p-0 data-[state=closed]:!animate-none md:hidden [&>button:first-child]:hidden"
          // It closes at once: the page being left is hidden mid-animation and would flash the menu on Back.
          // Sheets are full width on phones; the menu leaves the page visible beside it.
          style={{ width: 'min(85vw, 320px)' }}
        >
          <SheetTitle className="sr-only">Menu</SheetTitle>
          <Suspense fallback={null}>
            <Sidebars onNavigate={() => setOpen(false)} />
          </Suspense>
        </SheetContent>
      </Sheet>
      <p className="min-w-0 flex-1 truncate text-base font-medium">{item?.title ?? activeModule?.title ?? 'Potta'}</p>
      <NotificationBell />
    </header>
  );
}
