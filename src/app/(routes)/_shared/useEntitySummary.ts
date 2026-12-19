'use client';

import { useQuery } from '@tanstack/react-query';
import axios from 'config/axios.config';

export interface SummaryBucket {
  count: number;
  amount: number;
}

export interface PartySummaryBucket {
  amount: number;
  partyCount: number;
  documentCount: number;
}

export interface OverviewDateRange {
  from?: string;
  to?: string;
}

export function useEntitySummary<T = Record<string, unknown>>(
  endpoint: string,
  range?: OverviewDateRange,
  extraParams?: Record<string, string | undefined>,
) {
  const params: Record<string, string> = {};
  if (range?.from) params.from = range.from;
  if (range?.to) params.to = range.to;
  if (extraParams) {
    for (const [k, v] of Object.entries(extraParams)) {
      if (v) params[k] = v;
    }
  }

  return useQuery<T>({
    queryKey: ['entity-summary', endpoint, params],
    enabled: Boolean(endpoint),
    queryFn: async () => {
      const res = await axios.get(endpoint, { params });
      return res.data as T;
    },
    staleTime: 60 * 1000,
    refetchOnWindowFocus: false,
  });
}
