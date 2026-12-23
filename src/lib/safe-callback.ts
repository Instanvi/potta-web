/**
 * The page to open after signing in. The address comes from a link, so only pages of this app are
 * accepted: no other site, no `//host`, no `javascript:`.
 */
export function safeCallbackPath(url: string | null | undefined, home: string): string {
  if (!url?.startsWith('/')) return home;
  try {
    const base = 'https://app.invalid';
    const { origin, pathname, search, hash } = new URL(url, base);
    // Coming back here would start the sign-in over.
    if (origin !== base || pathname.startsWith('/auth-callback')) return home;
    return `${pathname}${search}${hash}`;
  } catch {
    return home;
  }
}
