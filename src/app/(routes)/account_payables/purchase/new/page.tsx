'use client';
import { DocumentDraft } from '@potta/components/providers/DocumentDraft';
import DocumentWorkspace from '@potta/components/document-workspace';
import { LocationSwitcher } from '@potta/components/shell/location-switcher';
import {
  DocumentEditorSplit,
  DocumentPreviewToggle,
  usePreviewDownload,
} from '@potta/components/document-editor-split';
import React from 'react';
import Left from './components/left';
import PdfView from './components/pdfview';
import { useDocumentPreview } from '@/hooks/use-document-preview';

const NewPurchaseOrderPage = () => {
  const { open: showPreview, setOpen: setShowPreview, toggle: togglePreview } = useDocumentPreview();
  const { registerDownload, onDownloadPdf } = usePreviewDownload();

  return (
    <DocumentWorkspace
      title="Purchase order"
      closeHref="/account_payables/purchase"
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
        downloadTitle="Purchase order"
        onDownloadPdf={onDownloadPdf}
        editor={<Left />}
        preview={<PdfView onRegisterDownload={registerDownload} />}
      />
    </DocumentWorkspace>
  );
};

export default function PurchaseOrderDraftPage() {
  return (
    <DocumentDraft>
      <NewPurchaseOrderPage />
    </DocumentDraft>
  );
}
