'use client';

import { Suspense } from 'react';
import RootLayout from '../../layout';
import ContactsContent from '../../../../components/shared/ContactsContent';
import { PageContainer } from '../../_shared/states';

function PayableContactsBody() {
  return <ContactsContent initialType="vendors" fixed />;
}

export default function PayableContactsPage() {
  return (
    <RootLayout>
      <PageContainer>
        <Suspense fallback={null}>
          <PayableContactsBody />
        </Suspense>
      </PageContainer>
    </RootLayout>
  );
}
