'use client';

import { type ReactNode, useState } from 'react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Line,
  LineChart,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { Panel } from '@/app/(routes)/_shared/states';
import { formatAmount } from '@/app/(routes)/_shared/format';

/** Checked for color-blind readers; keep a legend and the table view beside them. */
export const CHART_COLORS = { income: '#1E7F3A', expenses: '#E07B1A', profit: '#2563EB', previous: '#8A8F98' } as const;

export type Series = { key: string; label: string; color: string };
type Row = Record<string, string | number>;

const GRID = '#ECECEC';
const TICK = { fontSize: 11, fill: '#6B7280' };
const compact = (n: number) => new Intl.NumberFormat('en', { notation: 'compact', maximumFractionDigits: 1 }).format(n);

/** Panel with a chart, its legend, and the same figures as a table. */
export function ChartCard({
  title,
  note,
  series,
  rows,
  labelKey,
  labelTitle,
  empty,
  children,
}: {
  title: string;
  note?: ReactNode;
  series: Series[];
  rows: Row[];
  labelKey: string;
  labelTitle: string;
  /** Shown instead of the chart when every figure is zero. */
  empty: string;
  children: ReactNode;
}) {
  const [asTable, setAsTable] = useState(false);
  const hasData = rows.some((r) => series.some((s) => Number(r[s.key]) !== 0));

  return (
    <Panel className="flex min-w-0 flex-col p-4">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <h3 className="text-sm font-medium">{title}</h3>
          {note ? <p className="mt-0.5 text-xs text-muted-foreground">{note}</p> : null}
        </div>
        {hasData ? (
          <button
            type="button"
            aria-pressed={asTable}
            onClick={() => setAsTable((v) => !v)}
            className="shrink-0 text-xs text-primary hover:underline"
          >
            {asTable ? 'Show chart' : 'Show table'}
          </button>
        ) : null}
      </div>
      {!hasData ? (
        <p className="flex min-h-[220px] flex-1 items-center justify-center text-center text-sm text-muted-foreground">{empty}</p>
      ) : asTable ? (
        <div className="mt-3 max-h-[280px] overflow-auto">
          <table className="w-full text-sm">
            <thead className="sticky top-0 bg-table-head text-left text-xs text-muted-foreground">
              <tr>
                <th className="px-3 py-2 font-normal">{labelTitle}</th>
                {series.map((s) => (
                  <th key={s.key} className="px-3 py-2 text-right font-normal">
                    {s.label}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {rows.map((r) => (
                <tr key={String(r[labelKey])} className="border-b border-[#EEEEEE]">
                  <td className="whitespace-nowrap px-3 py-2">{r[labelKey]}</td>
                  {series.map((s) => (
                    <td key={s.key} className="whitespace-nowrap px-3 py-2 text-right tabular-nums">
                      {formatAmount(r[s.key])}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : (
        <>
          {series.length > 1 ? (
            <ul className="mt-3 flex flex-wrap gap-x-4 gap-y-1 text-xs text-muted-foreground">
              {series.map((s) => (
                <li key={s.key} className="flex items-center gap-1.5">
                  <span className="h-0.5 w-4 rounded-full" style={{ background: s.color }} />
                  {s.label}
                </li>
              ))}
            </ul>
          ) : null}
          <div className="mt-3 h-[220px] min-w-0 sm:h-[260px]">{children}</div>
        </>
      )}
    </Panel>
  );
}

const tooltip = {
  formatter: (value: number, name: string) => [`XAF ${formatAmount(value)}`, name] as [string, string],
  contentStyle: { borderRadius: 4, borderColor: '#DDDDDD', fontSize: 12 },
  labelStyle: { color: '#111111', fontWeight: 500 },
  itemStyle: { color: '#374151' },
};

export function TrendLines({ rows, series, labelKey }: { rows: Row[]; series: Series[]; labelKey: string }) {
  const below = rows.some((r) => series.some((s) => Number(r[s.key]) < 0));
  return (
    <ResponsiveContainer width="100%" height="100%">
      <LineChart data={rows} margin={{ top: 8, right: 12, left: 0, bottom: 0 }}>
        <CartesianGrid vertical={false} stroke={GRID} />
        <XAxis dataKey={labelKey} tickLine={false} axisLine={false} tick={TICK} minTickGap={28} />
        <YAxis tickLine={false} axisLine={false} tick={TICK} width={44} tickFormatter={compact} />
        {below ? <ReferenceLine y={0} stroke="#9CA3AF" /> : null}
        <Tooltip {...tooltip} />
        {series.map((s) => (
          <Line
            key={s.key}
            type="linear"
            dataKey={s.key}
            name={s.label}
            stroke={s.color}
            strokeWidth={2}
            strokeLinecap="round"
            strokeLinejoin="round"
            dot={rows.length === 1 ? { r: 4, fill: s.color } : false}
            activeDot={{ r: 5, stroke: '#FFFFFF', strokeWidth: 2 }}
            isAnimationActive={false}
          />
        ))}
      </LineChart>
    </ResponsiveContainer>
  );
}

export function Columns({ rows, series, labelKey }: { rows: Row[]; series: Series; labelKey: string }) {
  return (
    <ResponsiveContainer width="100%" height="100%">
      <BarChart data={rows} margin={{ top: 8, right: 4, left: 0, bottom: 0 }}>
        <CartesianGrid vertical={false} stroke={GRID} />
        <XAxis dataKey={labelKey} tickLine={false} axisLine={false} tick={TICK} minTickGap={8} />
        <YAxis tickLine={false} axisLine={false} tick={TICK} width={44} tickFormatter={compact} />
        <Tooltip {...tooltip} cursor={{ fill: 'rgba(0,0,0,0.04)' }} />
        <Bar dataKey={series.key} name={series.label} fill={series.color} radius={[4, 4, 0, 0]} maxBarSize={24} isAnimationActive={false} />
      </BarChart>
    </ResponsiveContainer>
  );
}
