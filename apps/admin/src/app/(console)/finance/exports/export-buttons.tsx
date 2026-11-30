'use client';

import { useState } from 'react';
import type { ActionResult } from '@/app/actions';
import { ReauthDialog } from '@/components/ui/reauth-dialog';
import { useReauth } from '@/components/ui/use-reauth';
import { EXPORT_FILES, EXPORT_INFO, exportHref, type ExportFile } from '@/lib/finance';

/** Fetches the CSV from the export route and hands it to the browser as a download. */
async function download(
  file: ExportFile,
  range: { from: string; to: string },
): Promise<ActionResult> {
  const res = await fetch(exportHref(file, range), { cache: 'no-store' });
  if (res.ok) {
    const url = URL.createObjectURL(await res.blob());
    const a = document.createElement('a');
    a.href = url;
    a.download = EXPORT_INFO[file].filename;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
    return { ok: true };
  }
  const message = await res.text().catch(() => '');
  if (res.status === 401 && res.headers.get('X-Reauth-Required')) {
    return { ok: false, reauth: true, error: message };
  }
  if (res.status === 401) return { ok: false, error: 'Your session has ended. Sign in again.' };
  if (res.status === 403) {
    return { ok: false, error: 'You do not have permission to download finance exports.' };
  }
  if (res.status === 429) {
    return { ok: false, error: 'Too many downloads. Wait a minute and try again.' };
  }
  return { ok: false, error: message || 'The export could not be downloaded.' };
}

/**
 * The three CSV downloads. Each needs a fresh authenticator code: the export route answers "re-authenticate" and the
 * dialog asks, then the same download is retried.
 */
export function ExportButtons({ range }: { range: { from: string; to: string } }) {
  const { attempt, pending, error, setError, reauth } = useReauth();
  const [done, setDone] = useState<string | null>(null);

  const run = (file: ExportFile) => {
    setError(null);
    setDone(null);
    attempt(
      () => download(file, range),
      () => setDone(`${EXPORT_INFO[file].label} downloaded.`),
    );
  };

  return (
    <>
      <ul className="plain-list">
        {EXPORT_FILES.map((f) => (
          <li key={f} style={{ marginBottom: 12 }}>
            <button
              type="button"
              className="button secondary"
              disabled={pending}
              onClick={() => run(f)}
            >
              Download {EXPORT_INFO[f].label} CSV
            </button>{' '}
            <span className="muted">{EXPORT_INFO[f].about}</span>
          </li>
        ))}
      </ul>
      {error ? (
        <p className="alert" role="alert">
          {error}
        </p>
      ) : null}
      {done ? <p role="status">{done}</p> : null}
      <ReauthDialog {...reauth} />
    </>
  );
}
