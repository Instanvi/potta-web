import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import axios from 'config/axios.config';
import { toast } from 'sonner';
import { apiErrorMessage } from '../../_shared/format';

export type TillStatus = 'OPEN' | 'CLOSED' | 'TO_APPROVE' | 'APPROVED';
type Amount = number | string | null;

export interface TillSession {
  uuid: string;
  cashAccountId: string;
  cashAccount: { code: string; name: string };
  status: TillStatus;
  openedAt: string;
  openedByName: string | null;
  openingCash: number | string;
  closedAt: string | null;
  closedByName: string | null;
  cashIn: Amount;
  cashOut: Amount;
  expectedCash: Amount;
  countedCash: Amount;
  difference: Amount;
  count: Record<string, number> | null;
  sales: { account: string; amount: number }[] | null;
  note: string | null;
  differenceReason: string | null;
  approvedByName: string | null;
}
export interface CurrentTills {
  open: TillSession[];
  lastCounts: { cashAccountId: string; countedCash: number; closedAt: string }[];
}
export interface TillPage {
  data: TillSession[];
  meta: { itemsPerPage: number; totalItems: number; currentPage: number; totalPages: number };
}
export interface CashierDifference {
  cashier: string;
  closings: number;
  wrong: number;
  missing: number;
  extra: number;
}

export const useCurrentTills = () =>
  useQuery({ queryKey: ['tills', 'current'], queryFn: async (): Promise<CurrentTills> => (await axios.get('/till-sessions/current')).data });

export const useTillSessions = (params: { page: number; limit: number; status?: TillStatus }) =>
  useQuery({ queryKey: ['tills', 'list', params], queryFn: async (): Promise<TillPage> => (await axios.get('/till-sessions', { params })).data });

export const useTillDifferences = (startDate: string) =>
  useQuery({
    queryKey: ['tills', 'differences', startDate],
    queryFn: async (): Promise<CashierDifference[]> => (await axios.get('/till-sessions/differences', { params: { startDate } })).data,
  });

const useTillMutation = <T,>(run: (input: T) => Promise<TillSession>, done: (till: TillSession) => string, failed: string) => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: run,
    onSuccess: (till) => {
      void queryClient.invalidateQueries({ queryKey: ['tills'] });
      void queryClient.invalidateQueries({ queryKey: ['cashbook'] });
      toast.success(done(till));
    },
    onError: (error) => toast.error(apiErrorMessage(error, failed)),
  });
};

export const useOpenTill = () =>
  useTillMutation(
    async (data: { cashAccountId: string; openingCash: number }) => (await axios.post('/till-sessions/open', data)).data,
    () => 'Till opened',
    'The till was not opened',
  );

export const useCloseTill = () =>
  useTillMutation(
    async ({ id, ...data }: { id: string; count: Record<string, number>; note?: string }) => (await axios.post(`/till-sessions/${id}/close`, data)).data,
    () => 'Till closed',
    'The till was not closed',
  );

export const useApproveTill = () =>
  useTillMutation(
    async ({ id, reason }: { id: string; reason: string }) => (await axios.post(`/till-sessions/${id}/approve`, { reason })).data,
    () => 'Difference approved and booked',
    'The difference was not approved',
  );
