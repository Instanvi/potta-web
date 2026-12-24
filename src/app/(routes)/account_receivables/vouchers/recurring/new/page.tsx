'use client';

import React from 'react';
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
import { useDocumentPreview } from '@/hooks/use-document-preview';

function NewRecurringVoucherPage() {
  const { open: showPreview, setOpen: setShowPreview, toggle: togglePreview } = useDocumentPreview();
  const { registerDownload, onDownloadPdf } = usePreviewDownload();

  return (
    <DocumentWorkspace
      title="New recurring voucher"
      closeHref="/account_receivables/vouchers/recurring"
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
        downloadTitle="Recurring voucher"
        onDownloadPdf={onDownloadPdf}
        editor={<Left />}
        preview={<PdfView onRegisterDownload={registerDownload} />}
      />
    </DocumentWorkspace>
  );
}

export default function RecurringVoucherDraftPage() {
  return (
    <DocumentDraft>
      <NewRecurringVoucherPage />
    </DocumentDraft>
  );
}
