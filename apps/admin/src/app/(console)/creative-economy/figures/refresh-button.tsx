'use client';

import { useRouter } from 'next/navigation';
import { useState, useTransition } from 'react';
import { refreshStatsAction } from '@/app/creative-economy-actions';

/** Queue a rebuild of the county figures now. The worker does the work, so the numbers update within a minute. */
export function RefreshButton() {
  const router = useRouter();
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [pending, start] = useTransition();
  return (
    <div style={{ display: 'grid', gap: 8 }}>
      <div className="row-actions">
        <button
          className="button"
          type="button"
          disabled={pending}
          onClick={() =>
            start(async () => {
              setMessage(null);
              setError(null);
              const res = await refreshStatsAction();
              if (res.ok) {
                setMessage('Refresh queued. Reload this page in a minute to see the new time.');
                router.refresh();
              } else setError(res.error);
            })
          }
        >
          {pending ? 'Queuing…' : 'Refresh figures now'}
        </button>
      </div>
      {message ? <p role="status">{message}</p> : null}
      {error ? (
        <p className="alert" role="alert">
          {error}
        </p>
      ) : null}
    </div>
  );
}
