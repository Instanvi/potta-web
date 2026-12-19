'use client';

import { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import RootLayout from '@/app/(routes)/layout';
import { ErrorState, PageContainer, PageHeader, Panel } from '@/app/(routes)/_shared/states';
import { EntityOverview, formatXaf, useOverviewPeriod } from '@/app/(routes)/_shared/EntityOverview';
import { type SummaryBucket, useEntitySummary } from '@/app/(routes)/_shared/useEntitySummary';
import { Button } from '@/components/shadcn/button';
import axios from 'config/axios.config';
import { extractBooksRows } from '@/lib/books-api';

export function InventoryOverviewPage() {
  const period = useOverviewPeriod('all');
  const [loadingItems, setLoadingItems] = useState(true);
  const [error, setError] = useState<unknown>(null);
  const [itemCount, setItemCount] = useState(0);

  const poSummary = useEntitySummary<{
    total: SummaryBucket;
    pending: SummaryBucket;
    approved: SummaryBucket;
    shipped: SummaryBucket;
  }>('/purchase-order/summary', period.range);

  const receiptSummary = useEntitySummary<{
    total: SummaryBucket;
    posted: SummaryBucket;
    draft: SummaryBucket;
  }>('/item-receipt/summary', period.range);

  const shipmentSummary = useEntitySummary<{
    total: SummaryBucket;
    shipped: SummaryBucket;
    delivered: SummaryBucket;
  }>('/shipment/summary', period.range);

  const loadItems = useCallback(async () => {
    setLoadingItems(true);
    setError(null);
    try {
      const itemsRes = await axios.get('/Item', { params: { page: 1, limit: 1 } });
      const itemsMeta = itemsRes?.data?.meta ?? itemsRes?.data;
      setItemCount(
        Number(itemsMeta?.totalItems ?? itemsMeta?.total ?? extractBooksRows(itemsRes?.data).length) || 0,
      );
    } catch (e) {
      setError(e);
    } finally {
      setLoadingItems(false);
    }
  }, []);

  useEffect(() => {
    void loadItems();
  }, [loadItems]);

  const isLoading =
    loadingItems ||
    poSummary.isLoading ||
    receiptSummary.isLoading ||
    shipmentSummary.isLoading;

  const refreshAll = () => {
    void loadItems();
    void poSummary.refetch();
    void receiptSummary.refetch();
    void shipmentSummary.refetch();
  };

  return (
    <RootLayout>
      <PageContainer className="flex flex-col gap-5">
        <PageHeader
          title="Trade overview"
          actions={
            <Button
              type="button"
              variant="outline"
              size="icon"
              className="size-9"
              onClick={refreshAll}
              disabled={isLoading}
              aria-label="Refresh"
              title="Refresh"
            >
              <i className={`ri-refresh-line text-base ${isLoading ? 'animate-spin' : ''}`} />
            </Button>
          }
        />

        {error ? (
          <ErrorState error={error} onRetry={refreshAll} />
        ) : (
          <>
            <EntityOverview
              title="Trade overview"
              variant="banner"
              period={period}
              isLoading={isLoading}
              stats={[
                {
                  label: 'Products & services',
                  value: itemCount,
                  hint: 'catalog items',
                },
                {
                  label: 'Purchase orders',
                  value: formatXaf(poSummary.data?.total?.amount),
                  hint: `${poSummary.data?.pending?.count ?? 0} pending`,
                },
                {
                  label: 'Item receipts',
                  value: receiptSummary.data?.total?.count ?? 0,
                  hint: `${receiptSummary.data?.posted?.count ?? 0} posted`,
                  tone: 'success',
                },
                {
                  label: 'Shipments',
                  value: shipmentSummary.data?.total?.count ?? 0,
                  hint: `${shipmentSummary.data?.delivered?.count ?? 0} delivered`,
                },
              ]}
            />

            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              <Link href="/inventory" className="block">
                <Panel className="p-4 transition-colors hover:border-primary/40">
                  <p className="text-sm font-medium text-foreground">Products & services</p>
                  <p className="mt-1 text-xs text-muted-foreground">Browse catalog, prices and stock</p>
                </Panel>
              </Link>
              <Link href="/account_payables/purchase" className="block">
                <Panel className="p-4 transition-colors hover:border-primary/40">
                  <p className="text-sm font-medium text-foreground">Purchase orders</p>
                  <p className="mt-1 text-xs text-muted-foreground">Review and approve vendor orders</p>
                </Panel>
              </Link>
              <Link href="/inventory/receipts" className="block">
                <Panel className="p-4 transition-colors hover:border-primary/40">
                  <p className="text-sm font-medium text-foreground">Item receipts</p>
                  <p className="mt-1 text-xs text-muted-foreground">Post incoming stock to inventory</p>
                </Panel>
              </Link>
              <Link href="/inventory/shipments" className="block">
                <Panel className="p-4 transition-colors hover:border-primary/40">
                  <p className="text-sm font-medium text-foreground">Shipments</p>
                  <p className="mt-1 text-xs text-muted-foreground">Track outbound deliveries</p>
                </Panel>
              </Link>
            </div>
          </>
        )}
      </PageContainer>
    </RootLayout>
  );
}
