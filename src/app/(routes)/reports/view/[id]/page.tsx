'use client';

import { redirect, useParams, useSearchParams } from 'next/navigation';
import { currentReportId, findReport, REPORT_CATEGORIES } from '@/lib/reports-catalog';
import { ReportRunner, type ReportMode } from '@/app/(routes)/reports/components/ReportRunner';
import { ReportPageShell } from '@/app/(routes)/reports/components/ReportPageShell';
import { EmptyState } from '@/app/(routes)/_shared/states';
import Link from 'next/link';

const MODES: Record<string, ReportMode> = {
  'trial-balance': 'asOf',
  'balance-sheet': 'asOf',
  'ar-ageing-summary': 'asOf',
  'ap-ageing-summary': 'asOf',
  'ar-ageing-detail': 'asOf',
  'ap-ageing-detail': 'asOf',
  collections: 'asOf',
  'statement-list': 'asOf',
  'pl-ytd': 'asOf',
  'balance-sheet-comparison': 'compareDates',
  'pl-comparison': 'comparePeriods',
};

export default function ReportViewPage() {
  const params = useParams();
  const query = useSearchParams().toString();
  const requested = String(params?.id ?? '');
  const id = currentReportId(requested);
  if (id !== requested) redirect(`/reports/view/${id}${query ? `?${query}` : ''}`);
  const report = findReport(id);
  const category = REPORT_CATEGORIES.find((c) => c.reports.some((r) => r.id === id));

  if (!report) {
    return (
      <ReportPageShell title="Report not found" description="This report id is not in the catalog.">
        <EmptyState
          variant="plain"
          title="Unknown report"
          description="Pick a report from the hub."
          action={
            <Link href="/reports" className="text-sm font-medium text-primary hover:underline">
              Back to reports
            </Link>
          }
        />
      </ReportPageShell>
    );
  }

  return (
    <ReportRunner
      key={id}
      reportId={id}
      title={report.title}
      description={`${category?.title ?? 'Reports'} · Generated from posted books data for this org.`}
      mode={MODES[id] ?? 'range'}
    />
  );
}
