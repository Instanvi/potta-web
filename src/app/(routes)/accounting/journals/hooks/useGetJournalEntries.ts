import { keepPreviousData, useQuery } from '@tanstack/react-query';
import { journalApi, journalKeys } from '../utils/api';
import { JournalFilter } from '../utils/types';

const useGetJournalEntries = ({ page = 1, limit = 20, search = '', scope = 'branch' }: JournalFilter = {}) =>
  useQuery({
    queryKey: journalKeys.list({ page, limit, search, scope }),
    queryFn: () => journalApi.getAll({ page, limit, search, scope }),
    placeholderData: keepPreviousData,
  });

export default useGetJournalEntries;
