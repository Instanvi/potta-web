import axios from 'config/axios.config';
import type { ReportScopeMode } from '@/lib/reports-catalog';

export type Metric = { value: number; previous: number; change: number | null };
export type Insight = { id: string; tone: 'good' | 'warning' | 'bad' | 'info'; title: string; detail: string; href?: string };

/** GET /accounting/dashboard/insights (potta-backend `InsightsService`). */
export type InsightsData = {
  period: { from: string; to: string; days: number };
  previousPeriod: { from: string; to: string };
  metrics: Record<
    'income' | 'expenses' | 'profit' | 'margin' | 'salesCount' | 'averageSale' | 'activeCustomers' | 'newCustomers',
    Metric
  >;
  trend: {
    bucket: 'day' | 'week' | 'month';
    points: { date: string; income: number; expenses: number; profit: number; previousIncome: number }[];
  };
  salesByHour: { hour: number; amount: number; count: number }[];
  salesByWeekday: { day: number; amount: number; count: number }[];
  topProducts: { id: string; name: string; quantity: number; revenue: number; profit: number | null }[];
  topCustomers: { id: string; name: string; revenue: number; sales: number; share: number }[];
  stock: {
    products: number;
    outOfStock: number;
    lowStock: number;
    value: number;
    notMoving: { days: number; count: number; value: number };
    reorder: { id: string; name: string; level: number; reorderPoint: number }[];
  };
  daysToPay: { customers: { days: number; count: number } | null; suppliers: { days: number; count: number } | null };
  cashForecast: {
    cashNow: number;
    points: { date: string; incoming: number; outgoing: number; balance: number }[];
    lowest: { date: string; balance: number };
    lateReceivables: { amount: number; count: number };
  };
  locations: { id: string; name: string; income: number; expenses: number; profit: number }[] | null;
  insights: Insight[];
};

export type InsightsParams = { from: string; to: string; scope: ReportScopeMode };

export const fetchInsights = async ({ from, to, scope }: InsightsParams) =>
  (
    await axios.get<InsightsData>('/accounting/dashboard/insights', {
      params: { from, to, scope: scope === 'organization' ? scope : undefined },
    })
  ).data;
