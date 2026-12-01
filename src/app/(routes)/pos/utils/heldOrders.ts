import type { SaleLineItem } from './sale';
import { computeTotals, getCartOpenedBy, setCartOpenedBy } from './sale';

export const HELD_ORDERS_KEY = 'heldOrders';
export const HELD_ORDERS_EVENT = 'potta-held-orders-changed';

export type HeldOrder = {
  id: string;
  items: SaleLineItem[];
  timestamp: string;
  total: number;
  /** Auth user who opened/took the order (waiter). */
  openedBy?: string | null;
};

export function readHeldOrders(): HeldOrder[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = localStorage.getItem(HELD_ORDERS_KEY);
    const parsed = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function writeHeldOrders(orders: HeldOrder[]) {
  localStorage.setItem(HELD_ORDERS_KEY, JSON.stringify(orders));
  window.dispatchEvent(new Event(HELD_ORDERS_EVENT));
}

/** Timestamp id without regex literals Tailwind can mis-scan as classes. */
export function nextHeldOrderId(existing: HeldOrder[] = readHeldOrders()): string {
  const iso = new Date().toISOString();
  const stamp = [
    iso.slice(0, 4),
    iso.slice(5, 7),
    iso.slice(8, 10),
    iso.slice(11, 13),
    iso.slice(14, 16),
    iso.slice(17, 19),
  ].join('');
  if (!existing.some((o) => o.id === stamp)) return stamp;
  return stamp + String(Math.floor(Math.random() * 90 + 10));
}

export function buildHeldOrder(
  items: SaleLineItem[],
  opts?: { id?: string; openedBy?: string | null },
): HeldOrder {
  const totals = computeTotals(items, 0);
  const openedBy = opts?.openedBy ?? getCartOpenedBy();
  return {
    id: opts?.id ?? nextHeldOrderId(),
    items,
    timestamp: new Date().toISOString(),
    total: totals.total,
    ...(openedBy ? { openedBy } : {}),
  };
}

/** Restore a held order into the cart and remember its opener for finalize. */
export function restoreHeldOrderToCart(order: HeldOrder) {
  setCartOpenedBy(order.openedBy ?? null);
}

export function subscribeHeldOrders(onChange: () => void) {
  const handler = () => onChange();
  window.addEventListener(HELD_ORDERS_EVENT, handler);
  window.addEventListener('storage', handler);
  return () => {
    window.removeEventListener(HELD_ORDERS_EVENT, handler);
    window.removeEventListener('storage', handler);
  };
}
