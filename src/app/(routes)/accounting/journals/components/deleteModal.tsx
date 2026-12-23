'use client';

import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useRouter } from 'next/navigation';
import DeleteDialog from '@/components/shared/DeleteDialog';
import { journalApi } from '../utils/api';

export default function DeleteModal({
  journalID,
  open,
  setOpen,
}: {
  journalID: string;
  open: boolean;
  setOpen: (open: boolean) => void;
}) {
  const queryClient = useQueryClient();
  const router = useRouter();
  const remove = useMutation({
    mutationFn: (id: string) => journalApi.delete(id),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ['get-all-journals'] });
      router.refresh();
    },
  });
  return <DeleteDialog open={open} setOpen={setOpen} noun="journal entry" onDelete={() => remove.mutateAsync(journalID)} />;
}
