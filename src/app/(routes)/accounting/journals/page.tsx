'use client';
import React, { useEffect, useState } from 'react';
import { useSearchParams } from 'next/navigation';
import RootLayout from '../../layout';
import { PageContainer } from '../../_shared/states';
import { useDataTableHandle } from '@potta/components/ui/data-table';
import TableComponents from './components/table';
import Filter from './components/filters';
import { Journal } from './utils/types';

const JournalsPage = () => {
  const searchParams = useSearchParams();
  const [search, setSearch] = useState(searchParams.get('id') || '');
  const [exportRows, setExportRows] = useState<Journal[]>([]);
  const { table, onTableChange } = useDataTableHandle<Journal>();

  useEffect(() => {
    const id = searchParams.get('id');
    if (id) setSearch(id);
  }, [searchParams]);

  return (
    <RootLayout>
      <PageContainer>
        
        <Filter search={search} onSearchChange={setSearch} rows={exportRows} table={table} />
        <TableComponents search={search} onRowsChange={setExportRows} onTableChange={onTableChange} />
      </PageContainer>
    </RootLayout>
  );
};

export default JournalsPage;
