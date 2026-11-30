'use client';

import { useRouter } from 'next/navigation';
import { useState } from 'react';
import {
  cancelBookingAction,
  feedbackModerationAction,
  noShowAction,
  refundBookingAction,
} from '@/app/mentorship-actions';
import { ConfirmDialog } from '@/components/ui/confirm-dialog';
import { FormDialog } from '@/components/ui/form-dialog';
import { ReauthDialog } from '@/components/ui/reauth-dialog';
import { useReauth } from '@/components/ui/use-reauth';
import { formatMoney, MIN_REASON, reasonProblem } from '@/lib/mentorship';
import { parseShillings } from '@/lib/payments';

type Dialog = 'cancel' | 'noshow' | 'refund' | null;

/**
 * Staff actions on one booking: cancel (mentee refunded in full), record a no-show, and an extra refund.
 * The refund needs payment.manage and a fresh authenticator code (the dialog asks); every action is audited.
 */
export function BookingActions({
  id,
  currency,
  canCancel,
  canNoShow,
  canRefund,
  refundableMinor,
}: {
  id: string;
  currency: string;
  canCancel: boolean;
  canNoShow: boolean;
  /** The viewer has payment.manage. */
  canRefund: boolean;
  refundableMinor: number;
}) {
  const router = useRouter();
  const [dialog, setDialog] = useState<Dialog>(null);
  const [party, setParty] = useState<'MENTEE' | 'MENTOR'>('MENTOR');
  const [amount, setAmount] = useState('');
  const [reason, setReason] = useState('');
  const { attempt, pending, error, setError, reauth } = useReauth();

  const close = () => {
    setDialog(null);
    setError(null);
    setAmount('');
    setReason('');
  };
  const done = () => {
    close();
    router.refresh();
  };
  const open = (d: Dialog) => {
    setError(null);
    setDialog(d);
  };

  const sendNoShow = () => {
    const problem = reasonProblem(reason);
    if (problem) return setError(problem);
    attempt(() => noShowAction(id, party, reason), done);
  };

  const sendRefund = () => {
    const problem = reasonProblem(reason);
    if (problem) return setError(problem);
    if (amount.trim()) {
      const minor = parseShillings(amount);
      if (minor === null) return setError('Enter the amount in shillings, like 500 or 500.50.');
      if (minor > refundableMinor)
        return setError(`You can refund at most ${formatMoney(refundableMinor, currency)}.`);
    }
    attempt(() => refundBookingAction(id, { amount, reason }), done);
  };

  const showRefund = canRefund && refundableMinor > 0;
  return (
    <section className="card" aria-label="Booking actions" style={{ padding: 20 }}>
      <h2>Actions</h2>
      <div className="row-actions">
        {canCancel ? (
          <button type="button" className="button danger" onClick={() => open('cancel')}>
            Cancel booking
          </button>
        ) : null}
        {canNoShow ? (
          <button type="button" className="button secondary" onClick={() => open('noshow')}>
            Record no-show
          </button>
        ) : null}
        {showRefund ? (
          <button type="button" className="button secondary" onClick={() => open('refund')}>
            Refund
          </button>
        ) : null}
      </div>
      {!canCancel && !canNoShow && !showRefund ? (
        <p className="muted">There is nothing to do on this booking.</p>
      ) : null}
      {!canRefund ? (
        <p className="muted">
          Refunds need the payment management permission, which your role does not have.
        </p>
      ) : null}

      <ConfirmDialog
        open={dialog === 'cancel'}
        title="Cancel this booking"
        confirmLabel="Cancel booking"
        tone="danger"
        reasonLabel="Reason (both people see this; kept in the audit log)"
        minReasonLength={MIN_REASON}
        pending={pending}
        error={dialog === 'cancel' ? error : null}
        onCancel={close}
        onConfirm={(r) => attempt(() => cancelBookingAction(id, r), done)}
      >
        <p className="muted" style={{ margin: 0 }}>
          The mentee is refunded in full and the mentor is told.
        </p>
      </ConfirmDialog>

      <FormDialog
        open={dialog === 'noshow'}
        title="Record a no-show"
        submitLabel="Record no-show"
        pending={pending}
        error={dialog === 'noshow' ? error : null}
        onCancel={close}
        onSubmit={sendNoShow}
      >
        <p className="muted" style={{ margin: 0 }}>
          A mentor no-show refunds the mentee in full. A mentee no-show refunds nothing.
        </p>
        <label className="field">
          Who did not show up
          <select
            className="input"
            value={party}
            onChange={(e) => setParty(e.target.value as 'MENTEE' | 'MENTOR')}
          >
            <option value="MENTOR">The mentor</option>
            <option value="MENTEE">The mentee</option>
          </select>
        </label>
        <label className="field">
          Reason
          <textarea
            className="textarea"
            value={reason}
            maxLength={1000}
            onChange={(e) => setReason(e.target.value)}
          />
        </label>
      </FormDialog>

      <FormDialog
        open={dialog === 'refund'}
        title="Refund this booking"
        submitLabel="Refund"
        pending={pending}
        error={dialog === 'refund' ? error : null}
        onCancel={close}
        onSubmit={sendRefund}
      >
        <p className="muted" style={{ margin: 0 }}>
          Up to {formatMoney(refundableMinor, currency)} can still be refunded. This needs a fresh
          authenticator code and is recorded in the audit log with your name.
        </p>
        <label className="field">
          Amount in shillings (leave empty to refund {formatMoney(refundableMinor, currency)})
          <input
            className="input"
            inputMode="decimal"
            value={amount}
            onChange={(e) => setAmount(e.target.value)}
          />
        </label>
        <label className="field">
          Reason
          <textarea
            className="textarea"
            value={reason}
            maxLength={1000}
            onChange={(e) => setReason(e.target.value)}
          />
        </label>
      </FormDialog>

      <ReauthDialog {...reauth} />
    </section>
  );
}

/** Hide a review from the public (with a reason the audit log keeps) or restore it. */
export function FeedbackModeration({
  id,
  mentorName,
  hidden,
}: {
  id: string;
  mentorName: string;
  hidden: boolean;
}) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const { attempt, pending, error, setError, reauth } = useReauth();
  const verb = hidden ? 'restore' : 'hide';
  const label = hidden ? 'Restore' : 'Hide';
  const close = () => {
    setOpen(false);
    setError(null);
  };
  return (
    <>
      <button
        type="button"
        className="button secondary small"
        aria-label={`${label} review of ${mentorName}`}
        onClick={() => setOpen(true)}
      >
        {label}
      </button>
      <ConfirmDialog
        open={open}
        title={`${label} this review`}
        confirmLabel={label}
        tone={hidden ? 'primary' : 'danger'}
        reasonLabel="Reason (kept in the audit log)"
        minReasonLength={MIN_REASON}
        pending={pending}
        error={error}
        onCancel={close}
        onConfirm={(reason) =>
          attempt(
            () => feedbackModerationAction(id, verb, reason),
            () => {
              close();
              router.refresh();
            },
          )
        }
      >
        <p className="muted" style={{ margin: 0 }}>
          {hidden
            ? 'The review shows on the mentor profile again.'
            : 'The review no longer shows on the mentor profile or counts toward their rating.'}
        </p>
      </ConfirmDialog>
      <ReauthDialog {...reauth} />
    </>
  );
}
