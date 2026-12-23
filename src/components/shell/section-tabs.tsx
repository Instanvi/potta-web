'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { getActiveModule, getActiveNavItem, visibleModules } from '@/lib/navigation';
import { TAB_LIST, tabClass } from '@/lib/tab-styles';
import { useCanOpenRoute } from '@/lib/use-can-open-route';

/** Tabs between the pages of one menu entry. Shown on the list pages only, not on create or detail pages. */
export function SectionTabs() {
  const pathname = usePathname();
  const canOpen = useCanOpenRoute();
  const activeId = getActiveModule(pathname)?.id;
  const items = visibleModules(canOpen).find((m) => m.id === activeId)?.items ?? [];
  const item = getActiveNavItem(pathname, items);
  const tabs = item?.tabs ?? [];
  if (tabs.length < 2 || !tabs.some((t) => t.href === pathname)) return null;

  return (
    <div className="flex shrink-0 bg-white px-5 pt-4 md:px-6">
      <nav aria-label={`${item?.title} pages`} className={TAB_LIST}>
        {tabs.map((tab) => {
          const on = tab.href === pathname;
          return (
            <Link key={tab.href} href={tab.href} aria-current={on ? 'page' : undefined} className={tabClass(on)}>
              {tab.title}
            </Link>
          );
        })}
      </nav>
    </div>
  );
}
