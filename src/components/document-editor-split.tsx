'use client';

import { ReactNode, useCallback, useRef } from 'react';
import {
  ResizableHandle,
  ResizablePanel,
  ResizablePanelGroup,
} from '@potta/components/resizable';
import { DocumentPreviewShell } from '@potta/components/document-master-detail';
import { useIsMobile } from '@/hooks/use-is-mobile';
import { cn } from '@potta/lib/utils';

/**
 * Keeps the latest PDF download in a ref.
 * Storing it in state re-renders the editor, which rebuilds the callback and
 * registers it again until React hits the maximum update depth.
 */
export function usePreviewDownload() {
  const downloadRef = useRef<(() => Promise<void>) | null>(null);
  const registerDownload = useCallback((fn: () => Promise<void>) => {
    downloadRef.current = fn;
  }, []);
  const onDownloadPdf = useCallback(async () => {
    await downloadRef.current?.();
  }, []);
  return { registerDownload, onDownloadPdf };
}

/** Header control that shows or hides the side-by-side document preview. */
export function DocumentPreviewToggle({ open, onToggle }: { open: boolean; onToggle: () => void }) {
  return (
    <button
      type="button"
      onClick={onToggle}
      aria-pressed={open}
      className={cn(
        'inline-flex h-9 shrink-0 items-center gap-1.5 rounded-[2px] border px-3 text-sm transition-colors',
        open ? 'border-primary/30 bg-brand-subtle text-primary' : 'border-black/10 bg-white text-foreground hover:bg-accent',
      )}
    >
      <i className={open ? 'ri-layout-right-2-line' : 'ri-eye-line'} />
      <span className="max-sm:sr-only">{open ? 'Hide preview' : 'Show preview'}</span>
    </button>
  );
}

/**
 * Editor and live preview side by side, with a drag handle between them.
 * The editor stays in place when the preview opens or closes, so nothing in it is lost.
 */
export function DocumentEditorSplit({
  open,
  onOpenChange,
  editor,
  preview,
  downloadTitle,
  onDownloadPdf,
  className,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  editor: ReactNode;
  preview: ReactNode;
  downloadTitle?: string;
  onDownloadPdf?: () => void | Promise<void>;
  className?: string;
}) {
  const isMobile = useIsMobile();
  const previewPane = (
    <DocumentPreviewShell title="Preview" downloadTitle={downloadTitle} onClose={() => onOpenChange(false)} onDownloadPdf={onDownloadPdf}>
      {preview}
    </DocumentPreviewShell>
  );

  // No room for two panes on a phone. The editor stays mounted, so nothing typed is lost.
  if (isMobile) {
    return (
      <div className={cn('flex h-full min-h-0 flex-1 flex-col bg-white', className)}>
        <div className={cn('min-h-0 flex-1 overflow-y-auto bg-[#F7F8F8]', open && 'hidden')}>{editor}</div>
        {open ? <div className="min-h-0 flex-1 overflow-hidden">{previewPane}</div> : null}
      </div>
    );
  }

  return (
    <div className={cn('flex h-full min-h-0 flex-1 flex-col bg-white', className)}>
      <ResizablePanelGroup direction="horizontal" className="min-h-0 flex-1 space-x-0">
        <ResizablePanel id="editor" order={1} minSize={40} defaultSize={open ? 56 : 100} className="min-w-0">
          <div className="h-full min-h-0 overflow-y-auto bg-[#F7F8F8]">{editor}</div>
        </ResizablePanel>
        {open ? (
          <>
            <ResizableHandle withHandle className="bg-transparent" />
            <ResizablePanel id="preview" order={2} minSize={26} defaultSize={44} className="min-w-0">
              <div className="h-full min-h-0 overflow-hidden border-l border-black/[0.08] bg-white">{previewPane}</div>
            </ResizablePanel>
          </>
        ) : null}
      </ResizablePanelGroup>
    </div>
  );
}
