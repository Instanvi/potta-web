'use client';

import React, { useEffect, useState } from 'react';

/**
 * Starts a form over each time its page is opened. Next keeps a page you left in memory with
 * everything typed in it (`cacheComponents`), and shows it again on the next visit, so a saved
 * document would come back as the start of a new one. Leaving the page runs the cleanup below,
 * and the new key gives the form a clean start.
 */
export function FreshOnReturn({ children }: { children: React.ReactNode }) {
  const [opened, setOpened] = useState(0);
  useEffect(() => () => setOpened((count) => count + 1), []);
  return <React.Fragment key={opened}>{children}</React.Fragment>;
}
