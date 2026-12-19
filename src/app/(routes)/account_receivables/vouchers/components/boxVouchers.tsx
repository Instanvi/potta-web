'use client';

import React, { FC } from 'react';
import {
  EntityOverview,
  formatXaf,
  useOverviewPeriod,
} from '../../../_shared/EntityOverview';
import {
  type SummaryBucket,
  useEntitySummary,
} from '../../../_shared/useEntitySummary';

const VouchersBox: FC = () => {
  const period = useOverviewPeriod('all');
  const { data: summary, isLoading } = useEntitySummary<{
    total: SummaryBucket;
    coupon: SummaryBucket;
    giftCard: SummaryBucket;
    cashback: SummaryBucket;
    loyaltyPoints: SummaryBucket;
  }>('/vouchers/summary', period.range);

  return (
    <EntityOverview
      title="Vouchers overview"
      variant="banner"
      period={period}
      isLoading={isLoading}
      stats={[
        {
          label: 'Coupons',
          value: formatXaf(summary?.coupon?.amount),
          hint: `${summary?.coupon?.count ?? 0} campaigns`,
        },
        {
          label: 'Gift cards',
          value: formatXaf(summary?.giftCard?.amount),
          hint: `${summary?.giftCard?.count ?? 0} cards`,
        },
        {
          label: 'Cashbacks',
          value: formatXaf(summary?.cashback?.amount),
          hint: `${summary?.cashback?.count ?? 0} campaigns`,
        },
        {
          label: 'Loyalty points',
          value: formatXaf(summary?.loyaltyPoints?.amount),
          hint: `${summary?.loyaltyPoints?.count ?? 0} programs`,
        },
      ]}
    />
  );
};

export default VouchersBox;
