'use client';

import { Suspense } from 'react';
import RootLayout from '../../layout';
import { PageContainer } from '../../_shared/states';
import InvoiceTable from './components/table';
import { InvoiceFilterProvider } from './_context/InvoiceFilterContext';
import { ListSkeleton } from '@/components/skeletons/pages';

const Invoice = () => (
  <InvoiceFilterProvider>
    <RootLayout>
      <div className="flex h-full min-h-0 flex-col">
        <Suspense fallback={<PageContainer><ListSkeleton banner={4} filters={2} /></PageContainer>}>
          <InvoiceTable />
        </Suspense>
      </div>
    </RootLayout>
  </InvoiceFilterProvider>
);

export default Invoice;
