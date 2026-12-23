'use client';
import { Suspense } from 'react';
import { useSearchParams } from 'next/navigation';
import RootLayout from '../../layout';
import ContactsContent, { readContactType } from '../../../../components/shared/ContactsContent';
import { PageContainer } from '../../_shared/states';
import { PartyListSkeleton } from '@/components/skeletons/pages';

function PosContactsBody() {
  const searchParams = useSearchParams();
  return <ContactsContent initialType={readContactType(searchParams.get('type'))} />;
}

export default function PosContactsPage() {
  return (
    <RootLayout>
      <PageContainer>
        <Suspense fallback={<PartyListSkeleton />}>
          <PosContactsBody />
        </Suspense>
      </PageContainer>
    </RootLayout>
  );
}
