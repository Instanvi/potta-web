'use client';

import { useEffect, useState, type ReactNode } from 'react';
import { ArrowSquareOut, FileArrowUp, FileText } from '@phosphor-icons/react';
import { Skeleton } from '@/components/ui/loaders';
import { picturesOf } from '@/lib/document-reading/read-file';
import { cn } from '@/lib/utils';

const MOST_PAGES = 8;

/** Blue is the file the user brought, green is the document Potta makes from the form. */
const TONES = {
  source: { on: 'border-[#1D4ED8] bg-white text-[#1D4ED8]', page: 'bg-[#EAF1FE]', icon: FileArrowUp },
  preview: { on: 'border-primary bg-white text-primary', page: 'bg-white', icon: FileText },
} as const;

/** The file that was read, to compare with the form. */
function SourceFile({ file }: { file: File }) {
  const [url, setUrl] = useState<string>();
  useEffect(() => {
    // Made here and not while rendering, so that every address that is made is also given back.
    const next = URL.createObjectURL(file);
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setUrl(next);
    return () => URL.revokeObjectURL(next);
  }, [file]);
  const [drawn, setDrawn] = useState<{ pages: string[]; total: number } | 'failed'>();
  useEffect(() => {
    let left = false;
    picturesOf(file, 1100, MOST_PAGES)
      .then((next) => !left && setDrawn(next))
      .catch(() => !left && setDrawn('failed'));
    return () => {
      left = true;
    };
  }, [file]);

  return (
    <div className="flex h-full min-h-0 flex-col">
      <div className="flex shrink-0 items-center justify-between gap-3 border-b border-[#1D4ED8]/15 px-3 py-2 text-xs text-[#1E3A8A]">
        <span className="min-w-0 truncate">
          <span className="font-medium">Uploaded</span> · {file.name}
        </span>
        <a href={url} target="_blank" rel="noreferrer" className="flex shrink-0 items-center gap-1 font-medium hover:underline">
          <ArrowSquareOut size={14} />
          Full size
        </a>
      </div>
      <div className="min-h-0 flex-1 space-y-3 overflow-auto p-3">
        {!drawn ? (
          <Skeleton className="mx-auto aspect-[1/1.41] w-full max-w-3xl" />
        ) : drawn === 'failed' ? (
          <p className="p-6 text-center text-sm">This file cannot be shown here. Open it at full size to compare it with the form.</p>
        ) : (
          <>
            {drawn.pages.map((page, i) => (
               
              <img
                key={i}
                src={page}
                alt={`Uploaded file ${file.name}, page ${i + 1}`}
                className="mx-auto w-full max-w-3xl rounded-[2px] bg-white shadow-[0_2px_10px_rgba(30,58,138,0.18)]"
              />
            ))}
            {drawn.total > drawn.pages.length ? (
              <p className="pb-2 text-center text-xs text-[#1E3A8A]">
                The first {drawn.pages.length} of {drawn.total} pages. Open it at full size to see the rest.
              </p>
            ) : null}
          </>
        )}
      </div>
    </div>
  );
}

/** The uploaded file and the document Potta makes, one click apart. Without a file, only the document. */
export function SourceOrPreview({ file, preview }: { file: File | null; preview: ReactNode }) {
  const [side, setSide] = useState<'source' | 'preview'>('source');
  if (!file) return <>{preview}</>;
  return (
    <div className={cn('flex h-full min-h-0 flex-col transition-colors', TONES[side].page)}>
      <div role="tablist" aria-label="What to show" className="grid shrink-0 grid-cols-2 bg-black/[0.04]">
        {(['source', 'preview'] as const).map((id) => {
          const { on, icon: Icon } = TONES[id];
          const selected = side === id;
          return (
            <button
              key={id}
              type="button"
              role="tab"
              aria-selected={selected}
              onClick={() => setSide(id)}
              className={cn(
                'flex h-10 items-center justify-center gap-2 border-t-2 text-sm transition-colors',
                selected ? cn(on, 'font-medium') : 'border-transparent text-muted-foreground hover:text-foreground',
              )}
            >
              <Icon size={16} weight={selected ? 'fill' : 'regular'} />
              {id === 'source' ? 'Uploaded file' : 'Potta document'}
            </button>
          );
        })}
      </div>
      <div className="min-h-0 flex-1">
        <div className={side === 'source' ? 'h-full' : 'hidden'}>
          <SourceFile key={`${file.name}-${file.lastModified}`} file={file} />
        </div>
        {/* Stays in place behind the tab: "Download PDF" above needs it. */}
        <div className={side === 'preview' ? 'h-full' : 'hidden'}>{preview}</div>
      </div>
    </div>
  );
}
