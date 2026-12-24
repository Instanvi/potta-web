import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import axios from 'config/axios.config';
import { toast } from 'sonner';
import { apiErrorMessage } from '@/app/(routes)/_shared/format';

export interface DocumentPayment {
  journalEntryId: string;
  date: string;
  amount: number;
  kind: 'PAYMENT' | 'DEPOSIT';
  description: string;
  voided: boolean;
}
export interface DocumentSettlement {
  total: number;
  open: number;
  settled: number;
  payments: DocumentPayment[];
}
export type DepositSide = 'CUSTOMER' | 'SUPPLIER';
export interface Deposit {
  uuid: string;
  number: string;
  side: DepositSide;
  party: { uuid: string; name: string } | null;
  amount: number | string;
  used: number | string;
  refunded: number | string;
  left: number;
  depositDate: string;
  reference: string | null;
  cashAccount: { code: string; name: string };
}
export interface DepositPage {
  data: Deposit[];
  /** Total of all deposits not used yet. */
  unused: number;
  meta: { itemsPerPage: number; totalItems: number; currentPage: number; totalPages: number };
}
export interface DepositPayload {
  side: DepositSide;
  partyId: string;
  amount: number;
  cashAccountId: string;
  depositDate: string;
  reference?: string;
  note?: string;
  requestKey: string;
}

/** What was paid on an invoice or bill, and what is still owed. */
export const useSettlement = (documentId: string, enabled = true) =>
  useQuery({
    queryKey: ['settlements', documentId],
    queryFn: async (): Promise<DocumentSettlement> => (await axios.get(`/settlements/${documentId}`)).data,
    enabled: enabled && !!documentId,
  });

export const useDeposits = (params: { side: DepositSide; partyId?: string; unused?: 'true'; page?: number; limit?: number }, enabled = true) =>
  useQuery({
    queryKey: ['deposits', params],
    queryFn: async (): Promise<DepositPage> => (await axios.get('/deposits', { params })).data,
    enabled,
  });

/** Everything a payment can change: the documents, their balances, credit, the cashbook. */
const CHANGED = ['settlements', 'deposits', 'credit', 'cashbook', 'get-one-invoicing', 'get-all-invoicing', 'get-all-invoicing-stats', 'bills'];

export const useInvalidateSettlements = () => {
  const queryClient = useQueryClient();
  return () => CHANGED.forEach((key) => void queryClient.invalidateQueries({ queryKey: [key] }));
};

const useSettlementMutation = <T,>(run: (input: T) => Promise<unknown>, done: string, failed: string) => {
  const invalidate = useInvalidateSettlements();
  return useMutation({
    mutationFn: run,
    onSuccess: () => {
      invalidate();
      toast.success(done);
    },
    onError: (error) => toast.error(apiErrorMessage(error, failed)),
  });
};

export const useVoidPayment = (documentId: string) =>
  useSettlementMutation(
    (data: { journalEntryId: string; reason: string }) => axios.post(`/settlements/${documentId}/void`, data),
    'Payment taken back',
    'The payment was not taken back',
  );

export const useCreateDeposit = () =>
  useSettlementMutation((data: DepositPayload) => axios.post('/deposits', data), 'Deposit recorded', 'The deposit was not recorded');

export const useUseDeposit = () =>
  useSettlementMutation(
    ({ id, ...data }: { id: string; invoiceId: string; amount?: number }) => axios.post(`/deposits/${id}/use`, data),
    'Deposit used',
    'The deposit was not used',
  );

export const useRefundDeposit = () =>
  useSettlementMutation(
    ({ id, ...data }: { id: string; amount: number; cashAccountId: string; refundDate: string }) => axios.post(`/deposits/${id}/refund`, data),
    'Refund recorded',
    'The refund was not recorded',
  );
