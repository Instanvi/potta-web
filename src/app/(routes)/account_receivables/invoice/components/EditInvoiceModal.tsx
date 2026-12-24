'use client';
import React, { useState } from 'react';
import Slider from '@potta/components/slideover';
import { DocumentDraft } from '@potta/components/providers/DocumentDraft';
import {
  DocumentEditorSplit,
  DocumentPreviewToggle,
  usePreviewDownload,
} from '@potta/components/document-editor-split';
import Left from '../new/components/left';
import PdfView from '../new/components/pdfview';
import { invoiceToDraft, type SavedInvoice } from '../_utils/invoice-draft';
import { useDocumentPreview } from '@/hooks/use-document-preview';

interface EditInvoiceModalProps {
  open: boolean;
  setOpen: (open: boolean) => void;
  invoice: SavedInvoice | null;
}

/** Starts from the saved invoice each time it is opened. */
const EditInvoiceForm = ({ invoice, onClose }: { invoice: SavedInvoice; onClose: () => void }) => {
  const { open: showPreview, setOpen: setShowPreview, toggle: togglePreview, show: showForNow } = useDocumentPreview();
  const { registerDownload, onDownloadPdf } = usePreviewDownload();
  // The panel stays on the invoice it was opened with, also when the list behind it refreshes.
  const [original] = useState(invoice);

  return (
    <DocumentDraft initial={invoiceToDraft(original)}>
      <div className="flex h-full min-h-0 w-full flex-col">
        <div className="flex shrink-0 items-center justify-end border-b border-black/[0.06] px-3 py-2">
          <DocumentPreviewToggle open={showPreview} onToggle={togglePreview} />
        </div>
        <div className="min-h-0 flex-1">
          <DocumentEditorSplit
            open={showPreview}
            onOpenChange={setShowPreview}
            downloadTitle="Invoice"
            onDownloadPdf={onDownloadPdf}
            editor={
              <Left
                isEditMode
                originalInvoice={original}
                onSave={onClose}
                onOpenPreview={showForNow}
              />
            }
            preview={<PdfView onRegisterDownload={registerDownload} />}
          />
        </div>
      </div>
    </DocumentDraft>
  );
};

const EditInvoiceModal: React.FC<EditInvoiceModalProps> = ({ open, setOpen, invoice }) => {
  if (!invoice) return null;
  return (
    <Slider
      edit={true}
      wide
      noPanelScroll
      title={`Edit invoice ${invoice.invoiceNumber || invoice.invoiceId}`}
      open={open}
      setOpen={setOpen}
    >
      {open ? <EditInvoiceForm invoice={invoice} onClose={() => setOpen(false)} /> : null}
    </Slider>
  );
};

export default EditInvoiceModal;
