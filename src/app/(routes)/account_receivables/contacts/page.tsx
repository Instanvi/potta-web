'use client';

import { Suspense } from 'react';
import RootLayout from '../../layout';
import ContactsContent from '../../../../components/shared/ContactsContent';
import { PageContainer } from '../../_shared/states';
import { PartyListSkeleton } from '@/components/skeletons/pages';

function ReceivableContactsBody() {
  return <ContactsContent initialType="customers" fixed />;
}

export default function ReceivableContactsPage() {
  return (
    <RootLayout>
      <PageContainer>
        <Suspense fallback={<PartyListSkeleton />}>
          <ReceivableContactsBody />
        </Suspense>
      </PageContainer>
    </RootLayout>
  );
}
