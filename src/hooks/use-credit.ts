import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import axios from 'config/axios.config';
import { toast } from 'sonner';
import { apiErrorMessage } from '@/app/(routes)/_shared/format';

export interface CustomerCredit {
  customerId: string;
  name: string;
  /** Null when no limit was set. */
  limit: number | null;
  used: number;
  available: number | null;
  daysLate: number;
  hold: boolean;
}
export interface CreditSettings {
  mode: 'WARN' | 'BLOCK';
  maxDaysLate: number | null;
}

export const useCreditSettings = () =>
  useQuery({ queryKey: ['credit', 'settings'], queryFn: async (): Promise<CreditSettings> => (await axios.get('/credit/settings')).data });

export const useCustomerCredits = () =>
  useQuery({ queryKey: ['credit', 'customers'], queryFn: async (): Promise<CustomerCredit[]> => (await axios.get('/credit/customers')).data });

export const useCustomerCredit = (customerId: string) =>
  useQuery({
    queryKey: ['credit', 'customer', customerId],
    queryFn: async (): Promise<CustomerCredit> => (await axios.get(`/credit/customers/${customerId}`)).data,
    enabled: !!customerId,
  });

const useCreditMutation = <T,>(run: (input: T) => Promise<unknown>, done: string) => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: run,
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ['credit'] });
      toast.success(done);
    },
    onError: (error) => toast.error(apiErrorMessage(error, 'Not saved')),
  });
};

export const useSaveCreditSettings = () =>
  useCreditMutation((settings: CreditSettings) => axios.put('/credit/settings', settings), 'Credit settings saved');

export const useSetCustomerCredit = () =>
  useCreditMutation(
    ({ customerId, ...change }: { customerId: string; creditLimit?: number; hold?: boolean }) => axios.put(`/credit/customers/${customerId}`, change),
    'Customer credit saved',
  );
