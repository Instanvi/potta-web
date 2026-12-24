'use client';
import React, { Suspense, useState } from 'react';
import { useSearchParams } from 'next/navigation';
import Left from './components/left';
import PdfView from './components/pdfview';
import { DocumentDraft } from '@potta/components/providers/DocumentDraft';
import DocumentWorkspace from '@potta/components/document-workspace';
import {
  DocumentEditorSplit,
  DocumentPreviewToggle,
  usePreviewDownload,
} from '@potta/components/document-editor-split';
import { LocationSwitcher } from '@potta/components/shell/location-switcher';
import { SourceOrPreview } from '@/components/document-reading/SourceOrPreview';
import { DocumentFormPageSkeleton } from '@/components/skeletons/pages';
import { useDocumentPreview } from '@/hooks/use-document-preview';

const NewInvoiceInner = () => {
  const { open: showPreview, setOpen: setShowPreview, toggle: togglePreview, show: showForNow } = useDocumentPreview();
  const [source, setSource] = useState<File | null>(null);
  const { registerDownload, onDownloadPdf } = usePreviewDownload();
  const initialInvoiceType = useSearchParams().get('type');

  return (
    <DocumentWorkspace
      title="New invoice"
      closeHref="/account_receivables/invoice"
      bodyClassName="flex flex-col overflow-hidden"
      headerActions={
        <>
          <LocationSwitcher />
          <DocumentPreviewToggle open={showPreview} onToggle={togglePreview} />
        </>
      }
    >
      <DocumentEditorSplit
        open={showPreview}
        onOpenChange={setShowPreview}
        downloadTitle="Invoice"
        onDownloadPdf={onDownloadPdf}
        editor={
          <Left
            initialInvoiceType={initialInvoiceType}
            onOpenPreview={showForNow}
            showPreview={showPreview}
            onSource={setSource}
          />
        }
        preview={<SourceOrPreview file={source} preview={<PdfView onRegisterDownload={registerDownload} />} />}
      />
    </DocumentWorkspace>
  );
};

export default function NewInvoicePage() {
  return (
    <DocumentDraft>
      <Suspense fallback={<DocumentFormPageSkeleton />}>
        <NewInvoiceInner />
      </Suspense>
    </DocumentDraft>
  );
}
