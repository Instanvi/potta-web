'use client';

import { useEffect, useRef, useState, type ReactElement } from 'react';
import { useQuery } from '@tanstack/react-query';
import type { DocumentProps } from '@react-pdf/renderer';
import { toast } from 'sonner';
import Button from '@potta/components/button';
import { CustomSheet } from '@potta/components/ui/sheet';
import { cn } from '@potta/lib/utils';
import { useOrganizationProfile } from '@/hooks/use-organization-profile';
import { downloadBlob } from '@/lib/download-blob';
import { orgToSeller, type PdfSeller } from '@/lib/org-to-seller';
import {
  buildReportDownload,
  REPORT_DOWNLOAD_FORMATS,
  rowsWithTotals,
  type ReportDownloadFormat,
} from '@/lib/report-download';
import type { ReportColumn } from '@/app/(routes)/reports/utils/api';

type Props = {
  reportId: string;
  title: string;
  columns: ReportColumn[];
  rows: Record<string, unknown>[];
  totals?: Record<string, number>;
  disabled?: boolean;
  /** Period / as-of label printed under the title. */
  period?: string;
  description?: string;
  /** Statement PDFs (profit and loss, balance sheet) keep their section layout. */
  renderPdf?: (seller: PdfSeller) => ReactElement<DocumentProps>;
};

/** What was on screen when the preview was opened, so a refetch cannot change it halfway. */
type Snapshot = Pick<Props, 'title' | 'columns' | 'rows' | 'totals' | 'period' | 'description'> & {
  id: string;
  seller: PdfSeller;
  pdfDocument?: ReactElement<DocumentProps>;
};

/** Enough to check a report without slowing the page down. The file always has every row. */
const ROWS_SHOWN = 200;

/** Preview the report on screen, then download it as PDF, Word, Excel, or CSV. */
export function ReportExportMenu({
  reportId,
  title,
  columns,
  rows,
  totals,
  disabled,
  period,
  description,
  renderPdf,
}: Props) {
  const [snapshot, setSnapshot] = useState<Snapshot | null>(null);
  const { data: org, isLoading: loadingOrg } = useOrganizationProfile();

  const open = () => {
    const seller = orgToSeller(org);
    setSnapshot({
      id: crypto.randomUUID(),
      title: (title || reportId).trim() || 'report',
      columns,
      rows,
      totals,
      period,
      description,
      seller,
      pdfDocument: renderPdf?.(seller),
    });
  };

  return (
    <>
      <Button
        type="button"
        text="Preview and download"
        theme="lightBlue"
        color
        disabled={disabled || loadingOrg || (rows.length === 0 && !totals)}
        icon={<i className="ri-eye-line" />}
        onClick={open}
      />
      {snapshot ? (
        <ReportPreview key={snapshot.id} snapshot={snapshot} onClose={() => setSnapshot(null)} />
      ) : null}
    </>
  );
}

/** Shows the finished file. Download saves that same file, so the two always match. */
function ReportPreview({ snapshot, onClose }: { snapshot: Snapshot; onClose: () => void }) {
  const [format, setFormat] = useState<ReportDownloadFormat>('pdf');
  const frame = useRef<HTMLIFrameElement>(null);
  const {
    data: file,
    isLoading,
    error,
    refetch,
  } = useQuery({
    queryKey: ['report-preview', snapshot.id, format],
    queryFn: () => buildReportDownload({ ...snapshot, filename: snapshot.title, format }),
    staleTime: Infinity,
    gcTime: 0,
    retry: false,
  });
  // Most phones cannot show a PDF inside a page, so they get the rows instead.
  const showPdf = format === 'pdf' && !!file && navigator.pdfViewerEnabled !== false;

  useEffect(() => {
    if (!showPdf || !file || !frame.current) return;
    const url = URL.createObjectURL(file.blob);
    frame.current.src = `${url}#toolbar=0&navpanes=0&view=FitH`;
    return () => URL.revokeObjectURL(url);
  }, [file, showPdf]);

  const save = () => {
    if (!file) return;
    downloadBlob(file.blob, file.filename);
    toast.success(`${file.filename} downloaded`);
  };

  return (
    <CustomSheet
      open
      onOpenChange={(next) => !next && onClose()}
      heading={snapshot.title}
      footer={
        <>
          {showPdf ? (
            <Button
              type="button"
              text="Print"
              theme="outline"
              color
              onClick={() => frame.current?.contentWindow?.print()}
            />
          ) : null}
          <Button
            type="button"
            text="Download"
            icon={<i className="ri-download-2-line" />}
            disabled={!file}
            onClick={save}
          />
        </>
      }
    >
      <div className="flex h-full flex-col gap-4">
        <div role="group" aria-label="File type" className="flex flex-wrap gap-2">
          {REPORT_DOWNLOAD_FORMATS.map((option) => (
            <button
              key={option.format}
              type="button"
              aria-pressed={format === option.format}
              onClick={() => setFormat(option.format)}
              className={cn(
                'rounded-[2px] border px-3 py-1.5 text-sm transition-colors',
                format === option.format
                  ? 'border-primary bg-primary text-primary-foreground'
                  : 'border-input bg-white text-foreground hover:bg-accent',
              )}
            >
              {option.label.replace(/ \(.*/, '')}
            </button>
          ))}
        </div>
        {isLoading ? (
          <div className="flex min-h-[50vh] flex-1 items-center justify-center text-sm text-muted-foreground">
            Loading preview…
          </div>
        ) : error ? (
          <div className="space-y-3">
            <p className="text-sm text-destructive">Could not make this file.</p>
            <Button type="button" text="Try again" theme="outline" color onClick={() => void refetch()} />
          </div>
        ) : showPdf ? (
          <iframe
            ref={frame}
            title={`Preview of ${snapshot.title}`}
            className="min-h-[50vh] w-full flex-1 rounded-[2px] border border-black/10"
          />
        ) : (
          <RowsPreview snapshot={snapshot} />
        )}
      </div>
    </CustomSheet>
  );
}

function shown(value: unknown, type: ReportColumn['type']) {
  if (value == null || value === '') return '';
  const amount = Number(value);
  if ((type === 'money' || type === 'number') && Number.isFinite(amount)) {
    return amount.toLocaleString('en-US', { maximumFractionDigits: 2 });
  }
  return String(value);
}

function RowsPreview({ snapshot }: { snapshot: Snapshot }) {
  const { columns, title, period } = snapshot;
  const rows = rowsWithTotals(snapshot.rows, columns, snapshot.totals);
  const visible = rows.slice(0, ROWS_SHOWN);
  const align = (type: ReportColumn['type']) =>
    type === 'money' || type === 'number' ? 'text-right tabular-nums' : 'text-left';
  return (
    <div className="space-y-3">
      {period ? <p className="text-sm text-muted-foreground">{period}</p> : null}
      <div className="overflow-x-auto rounded-[2px] border border-black/10">
        <table className="w-full text-sm" aria-label={title}>
          <thead className="bg-muted">
            <tr>
              {columns.map((column) => (
                <th key={column.key} className={cn('whitespace-nowrap px-3 py-2 font-medium', align(column.type))}>
                  {column.label}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {visible.map((row, index) => (
              <tr key={index} className="border-t border-black/[0.06]">
                {columns.map((column) => (
                  <td key={column.key} className={cn('whitespace-nowrap px-3 py-2', align(column.type))}>
                    {shown(row[column.key], column.type)}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {rows.length > visible.length ? (
        <p className="text-sm text-muted-foreground">
          Showing the first {visible.length} of {rows.length} rows. The file has all of them.
        </p>
      ) : null}
    </div>
  );
}

export type { ReportDownloadFormat };
