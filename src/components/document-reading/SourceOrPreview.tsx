'use client';

import { useEffect, useState, type ReactNode } from 'react';
import { Tabs } from '@/app/(routes)/_shared/states';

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
  if (!url) return null;
  if (file.type === 'application/pdf' || /\.pdf$/i.test(file.name)) {
    // Most phones cannot show a PDF inside a page.
    return navigator.pdfViewerEnabled === false ? (
      <p className="p-6 text-center text-sm">
        <a href={url} target="_blank" rel="noreferrer" className="font-medium text-primary underline">
          Open {file.name}
        </a>
      </p>
    ) : (
      <iframe title={`Your document: ${file.name}`} src={`${url}#navpanes=0&view=FitH`} className="h-full w-full border-0" />
    );
  }
  return (
    <a href={url} target="_blank" rel="noreferrer" title="Open at full size" className="block h-full overflow-auto bg-[#F2F2F2] p-3">
      {/* eslint-disable-next-line @next/next/no-img-element -- a file on this device */}
      <img src={url} alt={`Your document: ${file.name}`} className="mx-auto w-full max-w-3xl" />
    </a>
  );
}

/** The document that was read, with the usual preview behind a tab. Without a file, only the preview. */
export function SourceOrPreview({ file, preview }: { file: File | null; preview: ReactNode }) {
  const [tab, setTab] = useState<'source' | 'preview'>('source');
  if (!file) return <>{preview}</>;
  return (
    <div className="flex h-full min-h-0 flex-col">
      <Tabs
        className="mb-0 shrink-0 rounded-none"
        tabs={[
          { id: 'source', label: 'Your document' },
          { id: 'preview', label: 'Preview' },
        ]}
        value={tab}
        onChange={setTab}
      />
      <div className="min-h-0 flex-1">
        <div className={tab === 'source' ? 'h-full' : 'hidden'}>
          <SourceFile file={file} />
        </div>
        {/* Stays in place behind the tab: "Download PDF" above needs it. */}
        <div className={tab === 'preview' ? 'h-full' : 'hidden'}>{preview}</div>
      </div>
    </div>
  );
}
