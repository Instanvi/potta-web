'use client';
import Sidebars from '@potta/app/sidebar';
import { Suspense, useContext } from 'react';
import { ContextData } from '../../../components/providers/DataProvider';
import React from 'react';
import { SectionTabs } from '@/components/shell/section-tabs';

export default function RootLayout({ children }: { children: React.ReactNode }) {
  const context = useContext(ContextData);
  const railOnly = !!context?.toggle;
  // Rail is 56px; rail plus the links panel is 264px.
  const contentPad = railOnly ? 'w-full pl-14' : 'w-full pl-[264px]';

  return (
    <div className="relative flex h-screen min-h-0 w-full overflow-hidden">
      <div className="flex min-h-0 min-w-0 flex-1">
        <div className="z-10 flex min-h-0 min-w-0 flex-1">
          <div className="fixed z-50">
            <Suspense fallback={null}>
              <Sidebars />
            </Suspense>
          </div>

          <div className={`flex min-h-0 min-w-0 flex-1 flex-col ${contentPad}`}>
            <div className="relative mx-0 flex min-h-0 min-w-0 flex-1 flex-col">
              <SectionTabs />
              <main className="min-h-0 flex-1 overflow-y-auto overflow-x-hidden bg-[var(--main-bg)]">{children}</main>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
