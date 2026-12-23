'use client';

import React, { useContext, useMemo, useState } from 'react';
import { ContextData } from './DataProvider';
import { FreshOnReturn } from './FreshOnReturn';

type DocumentDraftProps = {
  /** The saved document when editing. Read once, when the form opens. */
  initial?: Record<string, unknown>;
  children: React.ReactNode;
};

/**
 * A private draft for one document form and its preview. Wrap every create or edit screen with it:
 * the shared provider lives as long as the app, so without this the lines of one document
 * would show up in the next one.
 */
export function DocumentDraft(props: DocumentDraftProps) {
  return (
    <FreshOnReturn>
      <Draft {...props} />
    </FreshOnReturn>
  );
}

function Draft({ initial, children }: DocumentDraftProps) {
  const shared = useContext(ContextData);
  const [data, setData] = useState<any>(() => initial ?? {});
  const value = useMemo(() => (shared ? { ...shared, data, setData } : shared), [shared, data]);
  return <ContextData.Provider value={value}>{children}</ContextData.Provider>;
}
