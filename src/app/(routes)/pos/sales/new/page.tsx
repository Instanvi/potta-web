'use client';
import React from 'react';
import Left from './components/left';
import PdfView from './components/pdfview';

import { FreshOnReturn } from '@potta/components/providers/FreshOnReturn';
import DocumentWorkspace from '@potta/components/document-workspace';
import { LocationSwitcher } from '@potta/components/shell/location-switcher';
import {
  DocumentEditorSplit,
  DocumentPreviewToggle,
  usePreviewDownload,
} from '@potta/components/document-editor-split';
import { DataProvider } from '@potta/components/providers/DataProvider';
import { useDocumentPreview } from '@/hooks/use-document-preview';

const NewSalesReciept = () => {
  const { open: showPreview, setOpen: setShowPreview, toggle: togglePreview } = useDocumentPreview();
  const { registerDownload, onDownloadPdf } = usePreviewDownload();

  // Own provider: this form keeps its state in `data`, which would otherwise clobber the till's cart.
  return (
    <DocumentWorkspace
      title="New Sale"
      closeHref="/pos/sales"
      bodyClassName="flex flex-col overflow-hidden"
      headerActions={
        <>
          <LocationSwitcher />
          <DocumentPreviewToggle open={showPreview} onToggle={togglePreview} />
        </>
      }
    >
      <DataProvider>
        <DocumentEditorSplit
          open={showPreview}
          onOpenChange={setShowPreview}
          downloadTitle="Sale receipt"
          onDownloadPdf={onDownloadPdf}
          editor={<Left />}
          preview={<PdfView onRegisterDownload={registerDownload} />}
        />
      </DataProvider>
    </DocumentWorkspace>
  );
};

export default function NewSalePage() {
  return (
    <FreshOnReturn>
      <NewSalesReciept />
    </FreshOnReturn>
  );
}
