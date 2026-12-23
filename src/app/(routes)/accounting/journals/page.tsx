'use client';
import React, { useEffect, useState } from 'react';
import { useSearchParams } from 'next/navigation';
import RootLayout from '../../layout';
import { PageContainer } from '../../_shared/states';
import { useDataTableHandle } from '@potta/components/ui/data-table';
import TableComponents from './components/table';
import Filter from './components/filters';
import type { ReportScopeMode } from '@/lib/reports-catalog';
import { Journal } from './utils/types';

const JournalsPage = () => {
  const searchParams = useSearchParams();
  const [search, setSearch] = useState(searchParams.get('id') || '');
  const [scope, setScope] = useState<ReportScopeMode>('branch');
  const [exportRows, setExportRows] = useState<Journal[]>([]);
  const { table, onTableChange } = useDataTableHandle<Journal>();

  useEffect(() => {
    const id = searchParams.get('id');
    if (id) setSearch(id);
  }, [searchParams]);

  return (
    <RootLayout>
      <PageContainer>
        
        <Filter
          search={search}
          onSearchChange={setSearch}
          scope={scope}
          onScopeChange={setScope}
          rows={exportRows}
          table={table}
        />
        <TableComponents search={search} scope={scope} onRowsChange={setExportRows} onTableChange={onTableChange} />
      </PageContainer>
    </RootLayout>
  );
};

export default JournalsPage;
