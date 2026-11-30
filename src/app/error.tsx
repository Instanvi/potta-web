'use client';

import { useEffect } from 'react';
import { ArrowClockwise, House } from '@phosphor-icons/react';
import { StateScreen } from '@potta/components/ui/state-screen';

function isChunkLoadError(error: Error) {
  const message = `${error.name} ${error.message}`;
  return (
    error.name === 'ChunkLoadError' ||
    /Loading chunk|Failed to load chunk|Failed to fetch RSC payload/i.test(message)
  );
}

export default function Error({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    if (!isChunkLoadError(error)) return;
    // Stale client after deploy: soft navigation cannot load old Turbopack chunks.
    const key = 'potta:chunk-reload';
    try {
      if (sessionStorage.getItem(key) === '1') return;
      sessionStorage.setItem(key, '1');
      window.location.reload();
    } catch {
      /* ignore storage failures */
    }
  }, [error]);

  const retry = () => {
    if (isChunkLoadError(error)) {
      try {
        sessionStorage.removeItem('potta:chunk-reload');
      } catch {
        /* ignore */
      }
      window.location.reload();
      return;
    }
    reset();
  };

  return (
    <StateScreen
      variant="error"
      eyebrow="Something went wrong"
      title="We couldn't load this page"
      description="An unexpected error occurred. Try again, and if it keeps happening contact your administrator."
      secondaryAction={{ label: 'Go home', href: '/', icon: <House size={16} /> }}
      primaryAction={{ label: 'Try again', onClick: retry, icon: <ArrowClockwise size={16} /> }}
      footer={error.digest ? `Reference: ${error.digest}` : undefined}
    >
      {process.env.NODE_ENV === 'development' && error.message && (
        <details className="mx-auto max-w-sm text-left">
          <summary className="cursor-pointer text-xs text-gray-400 hover:text-gray-600">Error details (development)</summary>
          <pre className="mt-2 overflow-auto whitespace-pre-wrap bg-gray-100 p-3 text-xs text-gray-700">{error.message}</pre>
        </details>
      )}
    </StateScreen>
  );
}
