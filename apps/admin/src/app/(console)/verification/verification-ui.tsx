'use client';

import { useRouter } from 'next/navigation';
import { useEffect, useState, useTransition } from 'react';
import {
  claimCaseAction,
  decideCaseAction,
  openEvidenceAction,
  releaseCaseAction,
} from '@/app/verification-actions';
import { ConfirmDialog } from '@/components/ui/confirm-dialog';
import { ReauthDialog } from '@/components/ui/reauth-dialog';
import { useReauth } from '@/components/ui/use-reauth';
import type { ActionKind } from '@/lib/verification';

const COPY: Record<
  ActionKind,
  { button: string; title: string; label: string; effect: string; danger: boolean; min: number }
> = {
  approve: {
    button: 'Approve',
    title: 'Approve this verification',
    label: 'Note (optional, reviewers only)',
    effect: 'The badge appears on the profile, search, mentor and marketplace views straight away.',
    danger: false,
    min: 0,
  },
  reject: {
    button: 'Reject',
    title: 'Reject this verification',
    label: 'Feedback (the applicant reads this)',
    effect: 'The applicant is told what to add and can apply again.',
    danger: true,
    min: 10,
  },
  'request-info': {
    button: 'Ask for more',
    title: 'Ask the applicant for more information',
    label: 'What should they add? (the applicant reads this)',
    effect: 'The case stays with you until they send it again.',
    danger: false,
    min: 10,
  },
  revoke: {
    button: 'Revoke',
    title: 'Revoke this verification',
    label: 'Reason (the applicant reads this)',
    effect: 'The badge is removed everywhere at once.',
    danger: true,
    min: 10,
  },
};

/** Claim, release and decide a case. The buttons shown follow what the API says the caller may do. */
export function CaseActions({
  id,
  status,
  isOwnCase,
  assignedToMe,
  unassigned,
  canDecide,
}: {
  id: string;
  status: string;
  isOwnCase: boolean;
  assignedToMe: boolean;
  unassigned: boolean;
  canDecide: boolean;
}) {
  const router = useRouter();
  const [kind, setKind] = useState<ActionKind | null>(null);
  const [expiry, setExpiry] = useState('');
  const [pending, start] = useTransition();
  const [problem, setProblem] = useState<string | null>(null);
  const { attempt, pending: deciding, error, setError, reauth } = useReauth();

  const close = () => {
    setKind(null);
    setError(null);
    setExpiry('');
  };

  const run = (fn: () => Promise<{ ok: boolean; error?: string }>) =>
    start(async () => {
      setProblem(null);
      const r = await fn();
      if (r.ok) router.refresh();
      else setProblem(r.error ?? 'That did not work.');
    });

  if (isOwnCase) {
    return (
      <p className="muted" role="note">
        This is your own application, so you cannot review it.
      </p>
    );
  }
  const copy = kind ? COPY[kind] : null;
  return (
    <>
      <span className="row-actions">
        {status === 'SUBMITTED' && unassigned ? (
          <button
            type="button"
            className="button"
            disabled={pending}
            onClick={() => run(() => claimCaseAction(id))}
          >
            Claim this case
          </button>
        ) : null}
        {status === 'UNDER_REVIEW' && assignedToMe ? (
          <button
            type="button"
            className="button secondary"
            disabled={pending}
            onClick={() => run(() => releaseCaseAction(id))}
          >
            Release
          </button>
        ) : null}
        {canDecide ? (
          <>
            <button type="button" className="button" onClick={() => setKind('approve')}>
              Approve
            </button>
            <button
              type="button"
              className="button secondary"
              onClick={() => setKind('request-info')}
            >
              Ask for more
            </button>
            <button type="button" className="button secondary" onClick={() => setKind('reject')}>
              Reject
            </button>
          </>
        ) : null}
        {status === 'VERIFIED' ? (
          <button type="button" className="button secondary" onClick={() => setKind('revoke')}>
            Revoke
          </button>
        ) : null}
      </span>
      {problem ? (
        <p className="alert" role="alert">
          {problem}
        </p>
      ) : null}
      {copy ? (
        <ConfirmDialog
          open
          title={copy.title}
          confirmLabel={copy.button}
          tone={copy.danger ? 'danger' : 'primary'}
          reasonLabel={copy.label}
          minReasonLength={copy.min}
          pending={deciding}
          error={error}
          onCancel={close}
          onConfirm={(text) =>
            kind &&
            attempt(
              () => decideCaseAction(id, kind, text, kind === 'approve' ? expiry : undefined),
              () => {
                close();
                router.refresh();
              },
            )
          }
        >
          <p className="muted" style={{ margin: 0 }}>
            {copy.effect}
          </p>
          {kind === 'approve' ? (
            <label className="field">
              Badge valid until (optional, default 12 months)
              <input
                className="input"
                type="date"
                value={expiry}
                onChange={(e) => setExpiry(e.target.value)}
              />
            </label>
          ) : null}
        </ConfirmDialog>
      ) : null}
      <ReauthDialog {...reauth} />
    </>
  );
}

interface Opened {
  url: string;
  watermark: string;
  mimeType: string;
  expiresAt: string;
}

/**
 * Opens one stored file for the assigned reviewer. The address lives about two minutes, so the viewer closes itself
 * then. The watermark text is also tiled over the picture here, so a screenshot of a PDF carries it too.
 */
export function EvidenceViewer({
  caseId,
  evidenceId,
  label,
  enabled,
}: {
  caseId: string;
  evidenceId: string;
  label: string;
  enabled: boolean;
}) {
  const [opened, setOpened] = useState<Opened | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [pending, start] = useTransition();

  useEffect(() => {
    if (!opened) return;
    const ms = new Date(opened.expiresAt).getTime() - Date.now();
    const t = setTimeout(() => setOpened(null), Math.max(0, ms));
    return () => clearTimeout(t);
  }, [opened]);

  const open = () =>
    start(async () => {
      setError(null);
      const r = await openEvidenceAction(caseId, evidenceId);
      if (r.ok) {
        setOpened({
          url: r.access.url,
          watermark: r.access.watermark,
          mimeType: r.access.mimeType,
          expiresAt: String(r.access.expiresAt),
        });
      } else setError(r.error);
    });

  return (
    <>
      <button
        type="button"
        className="button secondary small"
        disabled={!enabled || pending}
        title={enabled ? undefined : 'Claim this case to open its files'}
        aria-label={`Open ${label}`}
        onClick={open}
      >
        Open
      </button>
      {error ? (
        <span className="alert" role="alert">
          {error}
        </span>
      ) : null}
      {opened ? (
        <div
          role="dialog"
          aria-label={`Evidence: ${label}`}
          className="card"
          style={{ marginTop: 12 }}
        >
          <div style={{ position: 'relative', overflow: 'hidden' }}>
            {opened.mimeType === 'application/pdf' ? (
              <iframe
                title={label}
                src={opened.url}
                style={{ width: '100%', height: 480, border: 0 }}
              />
            ) : (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={opened.url} alt={label} style={{ maxWidth: '100%', display: 'block' }} />
            )}
            <div
              aria-hidden="true"
              style={{
                position: 'absolute',
                inset: 0,
                pointerEvents: 'none',
                opacity: 0.25,
                fontWeight: 700,
                transform: 'rotate(-20deg) scale(1.6)',
                lineHeight: '56px',
                wordBreak: 'break-all',
              }}
            >
              {Array.from({ length: 40 }, () => opened.watermark).join('   ')}
            </div>
          </div>
          <p className="muted">
            {opened.watermark}. This view closes in about two minutes. Do not save or share it.
          </p>
          <button type="button" className="button secondary small" onClick={() => setOpened(null)}>
            Close
          </button>
        </div>
      ) : null}
    </>
  );
}
