'use client';

import { useCallback, useEffect, useRef, useState, type ReactNode } from 'react';
import { createPortal } from 'react-dom';
import { Camera, CheckCircle, FileArrowUp, WarningCircle } from '@phosphor-icons/react';
import { toast } from 'sonner';
import { Button } from '@/components/shadcn/button';
import { AppSpinner } from '@/components/ui/loaders';
import { MAX_FILE_MB, ReadingError, readDocumentFile, type ReadingProgress } from '@/lib/document-reading/read-file';
import type { ReadDocument } from '@/lib/document-reading/types';

/** What the form did with the document. */
export type AppliedReading = {
  /** Fields that were filled in, in words: "supplier", "3 lines". */
  filled: string[];
  /** Things a person has to look at. */
  check: ReactNode[];
  /** Puts the form back as it was. */
  undo: () => void;
};

const STEPS: Record<ReadingProgress['step'], string> = {
  opening: 'Opening the file…',
  preparing: 'Reading the picture… the first time takes a little longer.',
  reading: 'Reading the text…',
  understanding: 'Filling in the form…',
};

const ACCEPT = 'application/pdf,image/jpeg,image/png,image/webp,image/heic,image/heif';

type State =
  | { status: 'idle' }
  | { status: 'reading'; name: string; progress: ReadingProgress }
  | { status: 'done'; name: string; applied: AppliedReading }
  | { status: 'error'; message: string };

/**
 * Fills in a form from a PDF or a photo, on this device. A file can be chosen, photographed, or dropped
 * anywhere on the page. Nothing is saved: the person checks the form and saves it.
 */
export function DocumentReader({
  what,
  onRead,
  onSource,
}: {
  /** What to ask for: "the supplier's invoice". */
  what: string;
  onRead: (document: ReadDocument) => AppliedReading;
  /** The file to show beside the form, or null when it was undone. */
  onSource?: (file: File | null) => void;
}) {
  const [state, setState] = useState<State>({ status: 'idle' });
  const [dragging, setDragging] = useState(false);
  const picker = useRef<HTMLInputElement>(null);
  const camera = useRef<HTMLInputElement>(null);
  const run = useRef(0);
  /** Puts back the form from before the last file that was read. */
  const undoLast = useRef<(() => void) | null>(null);
  const busy = state.status === 'reading';

  // The form changes while a file is being read; use what it is when reading ends.
  const latest = useRef({ onRead, onSource });
  useEffect(() => {
    latest.current = { onRead, onSource };
  });
  useEffect(() => () => void run.current++, []); // left the page: forget the answer

  const read = useCallback(async (file: File | undefined) => {
    if (!file) return;
    const mine = ++run.current;
    setState({ status: 'reading', name: file.name, progress: { step: 'opening' } });
    try {
      const document = await readDocumentFile(file, (progress) => {
        if (run.current === mine) setState({ status: 'reading', name: file.name, progress });
      });
      if (run.current !== mine) return;
      if (undoLast.current) {
        // A second file replaces the first one; it is not mixed with it. Wait until the form is back.
        undoLast.current();
        undoLast.current = null;
        await new Promise((resolve) => setTimeout(resolve, 50));
      }
      const applied = latest.current.onRead(document);
      undoLast.current = applied.undo;
      latest.current.onSource?.(file);
      setState({ status: 'done', name: file.name, applied });
    } catch (error) {
      if (run.current !== mine) return;
      if (!(error instanceof ReadingError)) console.error('Reading a document failed:', error);
      setState({ status: 'error', message: error instanceof ReadingError ? error.message : 'This file could not be read. Fill in the form by hand, or try another file.' });
    }
  }, []);

  useEffect(() => {
    let depth = 0;
    const hasFile = (event: DragEvent) => Array.from(event.dataTransfer?.types ?? []).includes('Files');
    const enter = (event: DragEvent) => {
      if (!hasFile(event)) return;
      event.preventDefault();
      depth++;
      setDragging(true);
    };
    const over = (event: DragEvent) => {
      if (hasFile(event)) event.preventDefault(); // or the browser opens the file and leaves the form
    };
    const leave = () => {
      depth = Math.max(0, depth - 1);
      if (!depth) setDragging(false);
    };
    const drop = (event: DragEvent) => {
      if (!hasFile(event)) return;
      event.preventDefault();
      depth = 0;
      setDragging(false);
      const files = event.dataTransfer?.files;
      if (files && files.length > 1) toast.info('Only the first file is read. Add the others one by one.');
      void read(files?.[0]);
    };
    window.addEventListener('dragenter', enter);
    window.addEventListener('dragover', over);
    window.addEventListener('dragleave', leave);
    window.addEventListener('drop', drop);
    return () => {
      window.removeEventListener('dragenter', enter);
      window.removeEventListener('dragover', over);
      window.removeEventListener('dragleave', leave);
      window.removeEventListener('drop', drop);
    };
  }, [read]);

  const chooser = (
    <>
      <Button type="button" variant="outline" size="sm" disabled={busy} onClick={() => picker.current?.click()}>
        <FileArrowUp size={16} />
        {state.status === 'idle' ? 'Choose a file' : 'Another file'}
      </Button>
      <Button type="button" variant="outline" size="sm" className="[@media(pointer:fine)]:hidden" disabled={busy} onClick={() => camera.current?.click()}>
        <Camera size={16} />
        Take a photo
      </Button>
    </>
  );

  return (
    <section aria-label="Read from a file" className="rounded-[2px] border border-dashed border-primary/40 bg-brand-subtle/40 px-4 py-3 md:px-5">
      {[picker, camera].map((input, i) => (
        <input
          key={i}
          ref={input}
          type="file"
          accept={i ? 'image/*' : ACCEPT}
          capture={i ? 'environment' : undefined}
          className="hidden"
          data-reader={i ? 'camera' : 'file'}
          onChange={(event) => {
            void read(event.target.files?.[0]);
            event.target.value = ''; // the same file can be chosen again
          }}
        />
      ))}

      <div aria-live="polite" className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0 flex-1 basis-64 text-sm">
          {state.status === 'idle' ? (
            <>
              <p className="font-medium">Fill in from {what}</p>
              <p className="mt-0.5 text-muted-foreground">
                PDF or photo, up to {MAX_FILE_MB} MB. It is read on this device and not sent anywhere.
              </p>
            </>
          ) : null}
          {state.status === 'reading' ? (
            <p className="flex items-center gap-2.5 py-1.5">
              <AppSpinner size={18} />
              <span>
                <span className="font-medium">{STEPS[state.progress.step]}</span>
                {state.progress.pages && state.progress.pages > 1 ? ` Page ${state.progress.page} of ${state.progress.pages}.` : ''}
              </span>
            </p>
          ) : null}
          {state.status === 'error' ? (
            <p role="alert" className="flex items-start gap-2 py-1.5 text-destructive">
              <WarningCircle size={18} weight="fill" className="mt-0.5 shrink-0" />
              {state.message}
            </p>
          ) : null}
          {state.status === 'done' ? (
            <>
              <p className="flex items-start gap-2">
                <CheckCircle size={18} weight="fill" className="mt-0.5 shrink-0 text-success" />
                <span className="min-w-0">
                  <span className="font-medium">
                    {state.applied.filled.length ? `Filled in: ${state.applied.filled.join(', ')}.` : 'Nothing could be filled in.'}
                  </span>{' '}
                  <span className="text-muted-foreground">Compare it with the document before you save.</span>
                </span>
              </p>
              {state.applied.check.length ? (
                <ul className="mt-2 space-y-1.5">
                  {state.applied.check.map((note, i) => (
                    <li key={i} className="flex items-start gap-2 text-[#92400E]">
                      <WarningCircle size={18} weight="fill" className="mt-0.5 shrink-0 text-[#B45309]" />
                      <span className="min-w-0">{note}</span>
                    </li>
                  ))}
                </ul>
              ) : null}
            </>
          ) : null}
        </div>
        <div className="flex shrink-0 flex-wrap gap-2">
          {busy ? (
            <Button
              type="button"
              variant="ghost"
              size="sm"
              onClick={() => {
                run.current++;
                setState({ status: 'idle' });
              }}
            >
              Stop
            </Button>
          ) : (
            chooser
          )}
          {state.status === 'done' || (state.status === 'error' && undoLast.current) ? (
            <Button
              type="button"
              variant="ghost"
              size="sm"
              onClick={() => {
                undoLast.current?.();
                undoLast.current = null;
                onSource?.(null);
                setState({ status: 'idle' });
              }}
            >
              Undo
            </Button>
          ) : null}
        </div>
      </div>

      {dragging
        ? createPortal(
            <div className="pointer-events-none fixed inset-0 z-[200] flex items-center justify-center bg-black/50 p-6">
              <p className="rounded-[2px] border-2 border-dashed border-primary bg-white px-10 py-8 text-center text-base font-medium">
                <FileArrowUp size={32} className="mx-auto mb-2 text-primary" />
                Drop {what} to fill in the form
              </p>
            </div>,
            document.body,
          )
        : null}
    </section>
  );
}
