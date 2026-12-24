import axios from 'config/axios.config';
import {
  CashbookDay,
  CashbookEntry,
  CashbookEntryPayload,
  CashbookFilter,
  CashbookPage,
} from './types';

const clean = <T extends object>(obj: T) =>
  Object.fromEntries(
    Object.entries(obj).filter(([, v]) => v !== undefined && v !== '')
  ) as Partial<T>;

export const cashbookApi = {
  list: async (filter: CashbookFilter = {}): Promise<CashbookPage> => {
    const res = await axios.get('/cashbook/entries', { params: clean(filter) });
    return res.data;
  },
  /** Money in and out per day, over every entry the filters match. */
  dailyTotals: async (filter: CashbookFilter = {}): Promise<CashbookDay[]> => {
    const res = await axios.get('/cashbook/daily-totals', { params: clean(filter) });
    return res.data;
  },
  getOne: async (entryId: string): Promise<CashbookEntry> => {
    const res = await axios.get(`/cashbook/entries/${entryId}`);
    return res.data;
  },
  create: async (data: CashbookEntryPayload): Promise<CashbookEntry> => {
    const res = await axios.post('/cashbook/entries', clean(data));
    return res.data;
  },
  update: async (
    entryId: string,
    data: Partial<CashbookEntryPayload>
  ): Promise<CashbookEntry> => {
    const res = await axios.put(`/cashbook/entries/${entryId}`, data);
    return res.data;
  },
  delete: async (entryId: string) => {
    const res = await axios.delete(`/cashbook/entries/${entryId}`);
    return res.data;
  },
};

export const cashbookKeys = {
  all: ['cashbook'] as const,
  list: (filter: CashbookFilter) => ['cashbook', 'entries', filter] as const,
  days: (filter: CashbookFilter) => ['cashbook', 'days', filter] as const,
  detail: (id: string) => ['cashbook', 'entry', id] as const,
};
