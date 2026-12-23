import { useMutation, useQueryClient } from '@tanstack/react-query';
import { invoiceApi } from '../_utils/api';

const useUpdateInvoice = (invoice_id: string) => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationKey: ['update-invoicing'],
    mutationFn: (data: unknown) => invoiceApi.update(invoice_id, data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['get-all-invoicing'] });
      queryClient.invalidateQueries({ queryKey: ['get-all-invoicing-stats'] });
      queryClient.invalidateQueries({ queryKey: ['get-one-invoicing', invoice_id] });
    },
  });
};

export default useUpdateInvoice;
