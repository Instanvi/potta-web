'use client';

import { useCallback, useState, useSyncExternalStore } from 'react';

const KEY = 'potta.documentPreview';
/** Room for the form and the page side by side. */
const WIDE = '(min-width: 1024px)';

const listeners = new Set<() => void>();
const subscribe = (onChange: () => void) => {
  const media = window.matchMedia(WIDE);
  listeners.add(onChange);
  media.addEventListener('change', onChange);
  return () => {
    listeners.delete(onChange);
    media.removeEventListener('change', onChange);
  };
};
const isWide = () => window.matchMedia(WIDE).matches;
const wanted = () => isWide() && localStorage.getItem(KEY) !== 'closed';

/**
 * The preview beside a document form. On a computer it is open from the start and stays open, on every
 * form, until the user closes it; that choice is remembered. On a phone it opens on request.
 */
export function useDocumentPreview() {
  const usual = useSyncExternalStore(subscribe, wanted, () => true);
  const [now, setNow] = useState<boolean | null>(null);
  const open = now ?? usual;

  /** The user's own choice, kept for the next form. */
  const setOpen = useCallback((next: boolean) => {
    setNow(next);
    if (!isWide()) return;
    if (next) localStorage.removeItem(KEY);
    else localStorage.setItem(KEY, 'closed');
    listeners.forEach((tell) => tell());
  }, []);
  const toggle = useCallback(() => setOpen(!open), [open, setOpen]);
  /** Opens it for this document only, for example to compare with a file that was just read. */
  const show = useCallback(() => setNow(true), []);

  return { open, setOpen, toggle, show };
}
