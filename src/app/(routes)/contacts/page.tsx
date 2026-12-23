'use client';

import { Suspense } from 'react';
import { useSearchParams } from 'next/navigation';
import RootLayout from '../layout';
import ContactsContent, { readContactType } from '../../../components/shared/ContactsContent';
import { PageContainer } from '../_shared/states';
import { PartyListSkeleton } from '@/components/skeletons/pages';

function ContactsBody() {
  const searchParams = useSearchParams();
  return <ContactsContent initialType={readContactType(searchParams.get('type'))} />;
}

export default function ContactsPage() {
  return (
    <RootLayout>
      <PageContainer>
        <Suspense fallback={<PartyListSkeleton />}>
          <ContactsBody />
        </Suspense>
      </PageContainer>
    </RootLayout>
  );
}
