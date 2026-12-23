'use client';

import { useState } from 'react';
import { Can } from '@/components/auth/can';
import { FreshOnReturn } from '@potta/components/providers/FreshOnReturn';
import DocumentWorkspace from '@potta/components/document-workspace';
import {
  DocumentEditorSplit,
  DocumentPreviewToggle,
} from '@potta/components/document-editor-split';
import { LocationSwitcher } from '@potta/components/shell/location-switcher';
import BillForm from './components/BillForm';
import { DocumentFormSkeleton } from '@/components/skeletons/pages';

function NewBillForm() {
  const [showPreview, setShowPreview] = useState(false);
  const togglePreview = () => setShowPreview((v) => !v);

  return (
    <DocumentWorkspace
      title="New bill"
      description="Record a vendor bill. It stays a draft until someone approves it."
      closeHref="/account_payables/bills"
      bodyClassName="flex flex-col overflow-hidden"
      headerActions={
        <>
          <LocationSwitcher />
          <DocumentPreviewToggle open={showPreview} onToggle={togglePreview} />
        </>
      }
    >
      <Can
        resource="Bill"
        action="create"
        loading={<DocumentFormSkeleton />}
        fallback={
          <p className="p-6 text-sm text-muted-foreground">
            You do not have permission to create bills.
          </p>
        }
      >
        <BillForm
          onOpenPreview={() => setShowPreview(true)}
          onTogglePreview={togglePreview}
          renderSplit={(form, preview, actions) => (
            <DocumentEditorSplit
              open={showPreview}
              onOpenChange={setShowPreview}
              downloadTitle="Bill"
              onDownloadPdf={actions?.onDownloadPdf}
              editor={form}
              preview={preview}
            />
          )}
        />
      </Can>
    </DocumentWorkspace>
  );
}

export default function NewBillPage() {
  return (
    <FreshOnReturn>
      <NewBillForm />
    </FreshOnReturn>
  );
}
