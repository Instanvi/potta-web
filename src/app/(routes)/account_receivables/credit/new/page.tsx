'use client';

import React, { useState } from 'react';
import Left from './components/left';
import PdfView from './components/pdfview';
import FileExtractDropzone from '@potta/components/FileExtractDropzone';
import { DocumentDraft } from '@potta/components/providers/DocumentDraft';
import DocumentWorkspace from '@potta/components/document-workspace';
import {
  DocumentEditorSplit,
  DocumentPreviewToggle,
  usePreviewDownload,
} from '@potta/components/document-editor-split';
import { LocationSwitcher } from '@potta/components/shell/location-switcher';

function NewCreditNotePage() {
  const [showPreview, setShowPreview] = useState(false);
  const [extracting, setExtracting] = useState(false);
  const { registerDownload, onDownloadPdf } = usePreviewDownload();
  const togglePreview = () => setShowPreview((v) => !v);

  const extractInvoiceData = async (_file: File) => {
    setExtracting(true);
    setTimeout(() => setExtracting(false), 1500);
  };

  return (
    <DocumentWorkspace
      title="New credit note"
      closeHref="/account_receivables/credit"
      bodyClassName="flex flex-col overflow-hidden"
      headerActions={
        <>
          <LocationSwitcher />
          <DocumentPreviewToggle open={showPreview} onToggle={togglePreview} />
        </>
      }
    >
      <FileExtractDropzone onExtract={extractInvoiceData} extracting={extracting}>
        <DocumentEditorSplit
          open={showPreview}
          onOpenChange={setShowPreview}
          downloadTitle="Credit note"
          onDownloadPdf={onDownloadPdf}
          editor={<Left onOpenPreview={() => setShowPreview(true)} />}
          preview={<PdfView onRegisterDownload={registerDownload} />}
        />
      </FileExtractDropzone>
    </DocumentWorkspace>
  );
}

export default function CreditNoteDraftPage() {
  return (
    <DocumentDraft>
      <NewCreditNotePage />
    </DocumentDraft>
  );
}
