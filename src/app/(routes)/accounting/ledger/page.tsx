'use client';
import { useState } from 'react';
import { Can } from '@/components/auth/can';
import RootLayout from '../../layout';
import { PageContainer, Tabs } from '../../_shared/states';
import AgingTab from './components/AgingTab';
import GeneralLedgerTab from './components/GeneralLedgerTab';

type Tab = 'general' | 'AR' | 'AP';

const TABS: { id: Tab; label: string; blurb: string }[] = [
  {
    id: 'general',
    label: 'General ledger',
    blurb: 'Posted account activity for the selected location and date range.',
  },
  {
    id: 'AR',
    label: 'Receivables aging',
    blurb: 'Customers who owe you, split by how long the balance has been unpaid.',
  },
  {
    id: 'AP',
    label: 'Payables aging',
    blurb: 'Vendors you owe, split by how long the balance has been unpaid.',
  },
];

const NoAccess = () => (
  <p className="text-sm text-muted-foreground">You do not have permission to view this ledger.</p>
);

const LedgerPage = () => {
  const [tab, setTab] = useState<Tab>('general');
  const active = TABS.find((t) => t.id === tab) ?? TABS[0];

  return (
    <RootLayout>
      <PageContainer>
        <Tabs tabs={TABS} value={tab} onChange={setTab} />
        <p className="-mt-2 mb-5 text-sm text-muted-foreground">{active.blurb}</p>
        {tab === 'general' ? (
          <Can resource="Ledger" action="view-entries" fallback={<NoAccess />}>
            <GeneralLedgerTab />
          </Can>
        ) : (
          <Can resource="Ledger" action="view-sub-ledgers" fallback={<NoAccess />}>
            <AgingTab key={tab} type={tab} />
          </Can>
        )}
      </PageContainer>
    </RootLayout>
  );
};

export default LedgerPage;
