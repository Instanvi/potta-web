'use client';

import { useContext, useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { useSession } from 'next-auth/react';
import { useQueryClient } from '@tanstack/react-query';
import {
  CaretDoubleLeft,
  CaretDoubleRight,
  PushPin,
  PushPinSlash,
  SignOut,
  User,
} from '@phosphor-icons/react';
import { ContextData } from '@potta/components/providers/DataProvider';
import { LocationSwitcher } from '@/components/shell/location-switcher';
import { AppIcon } from '@/components/app-icon';
import { cn } from '@potta/lib/utils';

import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@potta/components/shadcn/dropdown';
import {
  getActiveModule,
  getActiveNavItem,
  visibleModules,
  type NavModule,
} from '@/lib/navigation';
import { useCanOpenRoute } from '@/lib/use-can-open-route';
import { signOutWithAuthApi } from '@/lib/auth-sign-out';
import { accountTreeQueryOptions } from '../(routes)/accounting/_hooks/useAccounts';

/** Icon rail (module toggler) + links panel, as in instanvi-payroll-expense-fe. */
export const SIDEBAR_RAIL_WIDTH = 56;
export const SIDEBAR_PANEL_WIDTH = 208;
const PIN_STORAGE_KEY = 'potta.sidebar.panelPinned';

/** Accounting pages (Accounts, Journals, ...) all start from the chart of accounts. */
const isAccountingHref = (href: string) => href === '/accounting';

const RailButton = ({
  module,
  active,
  onSelect,
  onPrefetch,
}: {
  module: NavModule;
  active: boolean;
  onSelect: (module: NavModule) => void;
  onPrefetch?: (module: NavModule) => void;
}) => {
  const ModuleIcon = module.icon;
  return (
    <button
      type="button"
      title={module.title}
      aria-label={module.title}
      aria-pressed={active}
      onClick={() => onSelect(module)}
      onMouseEnter={() => onPrefetch?.(module)}
      onFocus={() => onPrefetch?.(module)}
      className={cn(
        'flex size-10 items-center justify-center rounded-md transition-colors',
        active
          ? 'bg-primary text-primary-foreground'
          : 'text-foreground/70 hover:bg-brand-subtle hover:text-primary'
      )}
    >
      <ModuleIcon size={20} weight={active ? 'fill' : 'regular'} />
    </button>
  );
};

const UserMenu = () => {
  const { data: session } = useSession();
  const router = useRouter();
  const initials = session?.user?.name
    ?.split(' ')
    .map((n) => n[0])
    .join('')
    .slice(0, 2)
    .toUpperCase();
  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <button
          type="button"
          aria-label="Account"
          className="flex size-9 items-center justify-center overflow-hidden rounded-full bg-primary text-xs font-medium text-white"
        >
          {initials || <User size={16} />}
        </button>
      </DropdownMenuTrigger>
      <DropdownMenuContent side="right" align="end" className="w-56">
        <DropdownMenuLabel className="font-normal">
          <p className="truncate text-sm font-medium">{session?.user?.name ?? 'Signed in'}</p>
          <p className="truncate text-xs text-muted-foreground">{session?.user?.email ?? ''}</p>
        </DropdownMenuLabel>
        <DropdownMenuSeparator />
        <DropdownMenuItem onClick={() => router.push('/settings/document-appearance')}>Settings</DropdownMenuItem>
        <DropdownMenuItem className="text-destructive" onClick={() => void signOutWithAuthApi()}>
          <SignOut size={16} className="mr-2" /> Sign out
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
};

/**
 * Icon rail and links panel. With `onNavigate` it is the phone menu: always open, and it reports
 * when a page is chosen.
 */
const Sidebars = ({ onNavigate }: { onNavigate?: () => void }) => {
  const inDrawer = !!onNavigate;
  const pathname = usePathname();
  const router = useRouter();
  const context = useContext(ContextData);
  const canOpen = useCanOpenRoute();
  const queryClient = useQueryClient();
  const collapsed = !inDrawer && !!context?.toggle;
  const [pinned, setPinned] = useState(false);
  const leaveTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    try {
      const next = window.localStorage.getItem(PIN_STORAGE_KEY) === '1';
      setPinned(next);
      if (next) context?.setToggle(false);
    } catch {
      /* ignore */
    }
    return () => {
      if (leaveTimer.current) clearTimeout(leaveTimer.current);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const modules = visibleModules(canOpen);
  const routeModule = getActiveModule(pathname);
  const [pickedId, setPickedId] = useState<string | null>(null);
  const highlightedId = inDrawer ? (pickedId ?? routeModule?.id) : (routeModule?.id ?? pickedId);
  const active = modules.find((m) => m.id === highlightedId) ?? modules[0];
  const activeItem = active ? getActiveNavItem(pathname, active.items) : null;

  // Only prefetch what this user may open; prefetchQuery skips fresh cache entries.
  const prefetchAccounts = () => {
    if (canOpen('/accounting')) {
      void queryClient.prefetchQuery(accountTreeQueryOptions());
    }
  };

  const prefetchForModule = (module: NavModule) => {
    if (module.items.some((i) => isAccountingHref(i.href))) prefetchAccounts();
  };

  // One-time warm-up while the browser is idle, so the first visit to Accounts is instant.
  useEffect(() => {
    const idle = (window as Window & {
      requestIdleCallback?: (cb: () => void) => number;
      cancelIdleCallback?: (id: number) => void;
    });
    if (idle.requestIdleCallback) {
      const id = idle.requestIdleCallback(prefetchAccounts);
      return () => idle.cancelIdleCallback?.(id);
    }
    const timer = setTimeout(prefetchAccounts, 1500);
    return () => clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const select = (module: NavModule) => {
    setPickedId(module.id);
    // On a phone this only switches the list; the page changes when a link is tapped.
    if (inDrawer) return;
    if (collapsed) context?.setToggle(false);
    if (routeModule?.id !== module.id) router.push(module.items[0].href);
  };

  const setPinnedPersist = (next: boolean) => {
    setPinned(next);
    try {
      window.localStorage.setItem(PIN_STORAGE_KEY, next ? '1' : '0');
    } catch {
      /* ignore */
    }
    if (next) context?.setToggle(false);
  };

  const openFromHover = () => {
    if (collapsed) context?.setToggle(false);
  };

  const closeIfUnpinned = () => {
    if (!pinned) context?.setToggle(true);
  };

  const handleMouseEnter = () => {
    if (leaveTimer.current) {
      clearTimeout(leaveTimer.current);
      leaveTimer.current = null;
    }
  };

  const handleMouseLeave = () => {
    if (pinned || inDrawer) return;
    if (leaveTimer.current) clearTimeout(leaveTimer.current);
    leaveTimer.current = setTimeout(() => closeIfUnpinned(), 180);
  };

  // The Potta logo opens the home module, so it gets no separate rail button.
  const homeModule = modules.find((m) => m.id === 'home');
  const top = modules.filter((m) => m.placement !== 'bottom' && m.id !== 'home');
  const bottom = modules.filter((m) => m.placement === 'bottom');
  const showPanel = !collapsed && !!active;

  return (
    <aside
      className="flex h-dvh border-r border-[color:var(--line)] bg-[var(--sidebar-bg)] font-sans"
      onMouseEnter={handleMouseEnter}
      onMouseLeave={handleMouseLeave}
    >
      <div className="flex w-14 shrink-0 flex-col items-center gap-2 py-3">
        {homeModule ? (
          <button
            type="button"
            title={homeModule.title}
            aria-label="Potta home"
            aria-pressed={homeModule.id === highlightedId}
            onClick={() => select(homeModule)}
            className={cn(
              'mb-2 flex size-10 items-center justify-center rounded-md transition-colors',
              homeModule.id === highlightedId ? 'bg-brand-subtle' : 'hover:bg-brand-subtle',
            )}
          >
            <img src="/icons/Potta.svg" alt="Potta" className="size-8 object-contain" />
          </button>
        ) : (
          <Link href="/" aria-label="Potta" className="mb-2 flex size-10 items-center justify-center rounded-md">
            <img src="/icons/Potta.svg" alt="Potta" className="size-8 object-contain" />
          </Link>
        )}
        <nav aria-label="Modules" className="flex flex-1 flex-col items-center gap-2">
          {top.map((m) => (
            <RailButton
              key={m.id}
              module={m}
              active={m.id === highlightedId}
              onSelect={select}
              onPrefetch={prefetchForModule}
            />
          ))}
        </nav>
        <div className="flex flex-col items-center gap-1">
          {bottom.map((m) => (
            <RailButton
              key={m.id}
              module={m}
              active={m.id === highlightedId}
              onSelect={select}
              onPrefetch={prefetchForModule}
            />
          ))}
          {inDrawer ? null : (
            <>
              <button
                type="button"
                title={collapsed ? 'Expand menu' : 'Collapse menu'}
                aria-label={collapsed ? 'Expand menu' : 'Collapse menu'}
                onMouseEnter={openFromHover}
                onFocus={openFromHover}
                onClick={() => context?.setToggle(!collapsed)}
                className="flex size-10 items-center justify-center rounded-md text-foreground/60 hover:bg-brand-subtle hover:text-primary"
              >
                {collapsed ? <CaretDoubleRight size={18} /> : <CaretDoubleLeft size={18} />}
              </button>
              <button
                type="button"
                title={pinned ? 'Unpin menu' : 'Pin menu open'}
                aria-label={pinned ? 'Unpin menu' : 'Pin menu open'}
                aria-pressed={pinned}
                onClick={() => setPinnedPersist(!pinned)}
                className={cn(
                  'flex size-10 items-center justify-center rounded-md transition-colors',
                  pinned
                    ? 'bg-brand-subtle text-primary'
                    : 'text-foreground/60 hover:bg-brand-subtle hover:text-primary'
                )}
              >
                {pinned ? <PushPin size={16} weight="fill" /> : <PushPinSlash size={16} />}
              </button>
            </>
          )}
          <UserMenu />
        </div>
      </div>

      {showPanel && (
        <div
          className="flex min-w-0 flex-1 flex-col border-l border-[color:var(--line)]"
          style={inDrawer ? undefined : { width: SIDEBAR_PANEL_WIDTH }}
        >
          <div className="shrink-0 border-b border-[color:var(--line)] px-3 pb-1 pt-3">
            <p className="truncate text-sm font-semibold text-foreground">{active.title}</p>
            <LocationSwitcher className="-ml-2.5 w-[calc(100%+1.25rem)] max-w-none" />
          </div>
          <nav
            aria-label={`${active.title} pages`}
            className="min-h-0 flex-1 space-y-0.5 overflow-y-auto px-2 py-2 font-sans"
          >
            {active.items.map((item) => {
              const on = activeItem?.href === item.href;
              const ItemIcon = item.icon;
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  onClick={onNavigate}
                  onMouseEnter={
                    isAccountingHref(item.href) ? prefetchAccounts : undefined
                  }
                  onFocus={
                    isAccountingHref(item.href) ? prefetchAccounts : undefined
                  }
                  className={cn(
                    'flex h-9 items-center gap-2.5 rounded-md px-2.5 text-sm transition-colors',
                    on
                      ? 'bg-brand-subtle font-medium text-primary'
                      : 'text-foreground hover:bg-brand-subtle hover:text-primary'
                  )}
                >
                  {item.appIcon ? (
                    <AppIcon src={item.appIcon} className="size-[18px]" />
                  ) : (
                    <ItemIcon size={18} weight={on ? 'fill' : 'regular'} />
                  )}
                  <span className="truncate">{item.title}</span>
                </Link>
              );
            })}
          </nav>
        </div>
      )}
    </aside>
  );
};

export default Sidebars;
