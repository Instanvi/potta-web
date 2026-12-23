'use client';
import Sidebars from '@potta/app/sidebar';
import { Suspense, useContext } from 'react';
import { ContextData } from '../../../components/providers/DataProvider';
import React from 'react';
import { MobileBar } from '@/components/shell/mobile-bar';
import { SectionTabs } from '@/components/shell/section-tabs';
import { RailSkeleton } from '@/components/skeletons/blocks';

export default function RootLayout({ children }: { children: React.ReactNode }) {
  const context = useContext(ContextData);
  const railOnly = !!context?.toggle;
  // Rail is 56px; rail plus the links panel is 264px.
  const contentPad = railOnly ? 'w-full md:pl-14' : 'w-full md:pl-[264px]';

  return (
    <div className="relative flex h-dvh min-h-0 w-full overflow-hidden">
      <div className="flex min-h-0 min-w-0 flex-1">
        <div className="z-10 flex min-h-0 min-w-0 flex-1">
          <div className="fixed z-50 hidden md:block">
            <Suspense fallback={<RailSkeleton />}>
              <Sidebars />
            </Suspense>
          </div>

          <div className={`flex min-h-0 min-w-0 flex-1 flex-col ${contentPad}`}>
            <div className="relative mx-0 flex min-h-0 min-w-0 flex-1 flex-col">
              <Suspense fallback={<div className="h-14 shrink-0 border-b border-[color:var(--line)] bg-white md:hidden" />}>
                <MobileBar />
              </Suspense>
              <Suspense fallback={null}>
                <SectionTabs />
              </Suspense>
              <main className="min-h-0 flex-1 overflow-y-auto overflow-x-hidden bg-[var(--main-bg)]">{children}</main>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
