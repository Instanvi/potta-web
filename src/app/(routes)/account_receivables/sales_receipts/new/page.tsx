'use client';
import React from 'react';
import Left from './components/left';
import PdfView from './components/pdfview';

import { DocumentDraft } from '@potta/components/providers/DocumentDraft';
import DocumentWorkspace from '@potta/components/document-workspace';
import { LocationSwitcher } from '@potta/components/shell/location-switcher';
import {
  DocumentEditorSplit,
  DocumentPreviewToggle,
  usePreviewDownload,
} from '@potta/components/document-editor-split';
import { useDocumentPreview } from '@/hooks/use-document-preview';

const NewSalesReciept = () => {
  const { open: showPreview, setOpen: setShowPreview, toggle: togglePreview } = useDocumentPreview();
  const { registerDownload, onDownloadPdf } = usePreviewDownload();


  return (
    <DocumentWorkspace
      title="Sales receipt"
      closeHref="/account_receivables/sales_receipts"
      className="bg-white"
      bodyClassName="flex flex-col overflow-hidden bg-white"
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
        downloadTitle="Sales receipt"
        onDownloadPdf={onDownloadPdf}
        editor={<Left />}
        preview={<PdfView onRegisterDownload={registerDownload} />}
      />
    </DocumentWorkspace>
  );
};

export default function NewSalesReceiptPage() {
  return (
    <DocumentDraft>
      <NewSalesReciept />
    </DocumentDraft>
  );
}
