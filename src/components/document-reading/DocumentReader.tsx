'use client';

import { useCallback, useEffect, useRef, useState, type ReactNode } from 'react';
import { createPortal } from 'react-dom';
import { ArrowCounterClockwise, Camera, CheckCircle, FileArrowUp, ShieldCheck, WarningCircle } from '@phosphor-icons/react';
import { toast } from 'sonner';
import { Button } from '@/components/shadcn/button';
import { FilePicture } from './FilePicture';
import { MAX_FILE_MB, picturesOf, ReadingError, readDocumentFile, type ReadingProgress } from '@/lib/document-reading/read-file';
import type { ReadDocument } from '@/lib/document-reading/types';
import { cn } from '@/lib/utils';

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
  | { status: 'error'; name: string; message: string };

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
  const [picture, setPicture] = useState<string | null>(null);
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
    setPicture(null);
    void picturesOf(file, 260)
      .then(({ pages }) => run.current === mine && setPicture(pages[0]))
      .catch(() => undefined); // the drawn sheet of paper stays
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
      setState({ status: 'error', name: file.name, message: error instanceof ReadingError ? error.message : 'This file could not be read. Fill in the form by hand, or try another file.' });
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

  const start = () => {
    setState({ status: 'idle' });
    setPicture(null);
  };
  const idle = state.status === 'idle';

  return (
    <section
      aria-label="Read from a file"
      className={cn(
        'relative overflow-hidden rounded-[2px] border bg-white',
        idle ? 'border-dashed border-primary/40 bg-gradient-to-r from-brand-subtle to-white' : 'border-black/[0.08]',
      )}
    >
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

      <div className="flex gap-4 px-4 py-4 sm:gap-5 sm:px-5">
        <button
          type="button"
          tabIndex={-1}
          aria-hidden
          disabled={busy}
          onClick={() => picker.current?.click()}
          className="shrink-0 self-start transition-transform enabled:hover:-translate-y-0.5"
        >
          <FilePicture picture={idle ? null : picture} name={idle ? undefined : state.name} reading={busy} />
        </button>

        <div className="flex min-w-0 flex-1 flex-col justify-center gap-3">
          <div aria-live="polite" className="text-sm">
            {state.status === 'idle' ? (
              <>
                <p className="text-base font-medium">Have {what}?</p>
                <p className="mt-0.5 text-muted-foreground">Drop it here and Potta fills in the form for you. PDF or photo, up to {MAX_FILE_MB} MB.</p>
              </>
            ) : (
              <p className="truncate text-xs text-muted-foreground">{state.name}</p>
            )}
            {state.status === 'reading' ? (
              <p className="mt-0.5 text-base font-medium">
                {STEPS[state.progress.step]}
                {state.progress.pages && state.progress.pages > 1 ? ` Page ${state.progress.page} of ${state.progress.pages}.` : ''}
              </p>
            ) : null}
            {state.status === 'error' ? (
              <p role="alert" className="mt-1 flex items-start gap-2 text-destructive">
                <WarningCircle size={18} weight="fill" className="mt-0.5 shrink-0" />
                {state.message}
              </p>
            ) : null}
            {state.status === 'done' ? (
              <>
                <p className="mt-1 flex items-start gap-2">
                  <CheckCircle size={18} weight="fill" className="mt-0.5 shrink-0 text-success" />
                  <span className="min-w-0">
                    <span className="font-medium">
                      {state.applied.filled.length ? `Filled in: ${state.applied.filled.join(', ')}.` : 'Nothing could be filled in.'}
                    </span>{' '}
                    <span className="text-muted-foreground">Compare it with the document before you save.</span>
                  </span>
                </p>
                {state.applied.check.map((note, i) => (
                  <p key={i} className="mt-1.5 flex items-start gap-2 text-[#92400E]">
                    <WarningCircle size={18} weight="fill" className="mt-0.5 shrink-0 text-[#B45309]" />
                    <span className="min-w-0">{note}</span>
                  </p>
                ))}
              </>
            ) : null}
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {busy ? (
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => {
                  run.current++;
                  start();
                }}
              >
                Stop
              </Button>
            ) : (
              <>
                <Button type="button" variant={idle ? 'default' : 'outline'} size="sm" onClick={() => picker.current?.click()}>
                  <FileArrowUp size={16} />
                  {idle ? 'Choose a file' : 'Another file'}
                </Button>
                <Button type="button" variant="outline" size="sm" className="bg-white [@media(pointer:fine)]:hidden" onClick={() => camera.current?.click()}>
                  <Camera size={16} />
                  Take a photo
                </Button>
              </>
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
                  start();
                }}
              >
                <ArrowCounterClockwise size={16} />
                Undo
              </Button>
            ) : null}
            {idle ? (
              <span className="flex items-center gap-1.5 text-xs text-muted-foreground">
                <ShieldCheck size={15} className="shrink-0 text-primary" />
                Read on this device, not sent anywhere
              </span>
            ) : null}
          </div>
        </div>
      </div>

      {dragging
        ? createPortal(
            <div className="pointer-events-none fixed inset-0 z-[200] flex items-center justify-center bg-black/50 p-6">
              <p className="rounded-[2px] border-2 border-dashed border-primary bg-white px-10 py-8 text-center text-base font-medium">
                <FilePicture className="mx-auto mb-4" />
                Drop {what} to fill in the form
              </p>
            </div>,
            document.body,
          )
        : null}
    </section>
  );
}
