'use client';

import { useRouter } from 'next/navigation';
import { useState, useTransition } from 'react';
import {
  approveScholarshipAction,
  openEvidenceAction,
  rejectScholarshipAction,
} from '@/app/membership-actions';
import { FormDialog } from '@/components/ui/form-dialog';
import { validateReason } from '@/lib/membership';

type Dialog = 'approve' | 'reject' | null;

/** Review actions on one application: open the evidence, approve for a period, or decline with a note. */
export function ScholarshipActions({
  applicationId,
  open,
  hasEvidence,
}: {
  applicationId: string;
  open: boolean;
  hasEvidence: boolean;
}) {
  const router = useRouter();
  const [dialog, setDialog] = useState<Dialog>(null);
  const [note, setNote] = useState('');
  const [months, setMonths] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [pending, start] = useTransition();

  const close = () => {
    setDialog(null);
    setError(null);
    setNote('');
    setMonths('');
  };

  const send = (kind: 'approve' | 'reject') => {
    const problem = validateReason(note);
    if (problem) return setError(problem);
    start(async () => {
      const res =
        kind === 'approve'
          ? await approveScholarshipAction(applicationId, { note, months })
          : await rejectScholarshipAction(applicationId, note);
      if (res.ok) {
        close();
        router.refresh();
      } else setError(res.error);
    });
  };

  const evidence = () =>
    start(async () => {
      const res = await openEvidenceAction(applicationId);
      if (res.ok) window.open(res.url, '_blank', 'noopener,noreferrer');
      else setError(res.error);
    });

  return (
    <section className="card" aria-label="Review" style={{ padding: 20 }}>
      <h2>Review</h2>
      <div className="row-actions">
        {hasEvidence ? (
          <button type="button" className="button secondary" disabled={pending} onClick={evidence}>
            Open evidence
          </button>
        ) : (
          <span className="muted">No evidence file was attached.</span>
        )}
        {open ? (
          <>
            <button
              type="button"
              className="button"
              disabled={pending}
              onClick={() => {
                setError(null);
                setDialog('approve');
              }}
            >
              Approve
            </button>
            <button
              type="button"
              className="button danger"
              disabled={pending}
              onClick={() => {
                setError(null);
                setDialog('reject');
              }}
            >
              Decline
            </button>
          </>
        ) : null}
      </div>
      {error && dialog === null ? (
        <p className="alert" role="alert">
          {error}
        </p>
      ) : null}
      <p className="muted">
        Opening the evidence is recorded in the audit log. The link works for five minutes.
      </p>

      <FormDialog
        open={dialog === 'approve'}
        title="Approve this scholarship"
        submitLabel="Approve and grant Pro"
        pending={pending}
        error={dialog === 'approve' ? error : null}
        onCancel={close}
        onSubmit={() => send('approve')}
      >
        <p className="muted" style={{ margin: 0 }}>
          The member gets Pro right away (source: Scholarship) and is told. It ends on its own, with
          a reminder three days before.
        </p>
        <label className="field">
          Months (leave empty for the default set in Settings)
          <input
            className="input"
            inputMode="numeric"
            value={months}
            onChange={(e) => setMonths(e.target.value)}
          />
        </label>
        <label className="field">
          Note to the member
          <textarea
            className="textarea"
            value={note}
            maxLength={500}
            onChange={(e) => setNote(e.target.value)}
          />
        </label>
      </FormDialog>

      <FormDialog
        open={dialog === 'reject'}
        title="Decline this application"
        submitLabel="Decline"
        pending={pending}
        error={dialog === 'reject' ? error : null}
        onCancel={close}
        onSubmit={() => send('reject')}
      >
        <label className="field">
          Note to the member (say what they can do next)
          <textarea
            className="textarea"
            value={note}
            maxLength={500}
            onChange={(e) => setNote(e.target.value)}
          />
        </label>
      </FormDialog>
    </section>
  );
}
