'use client';

import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { extendMembershipAction, revokeMembershipAction } from '@/app/membership-actions';
import { FormDialog } from '@/components/ui/form-dialog';
import { ReauthDialog } from '@/components/ui/reauth-dialog';
import { useReauth } from '@/components/ui/use-reauth';
import { validateExtend, validateReason } from '@/lib/membership';

type Dialog = 'extend' | 'revoke' | null;

/**
 * Staff actions on one membership: extend by days, or end Pro now. Both need a reason that is kept in the member's
 * history and the audit log; ending Pro also needs a fresh authenticator code.
 */
export function MembershipActions({
  membershipId,
  canChange,
}: {
  membershipId: string;
  canChange: boolean;
}) {
  const router = useRouter();
  const [dialog, setDialog] = useState<Dialog>(null);
  const [days, setDays] = useState('30');
  const [reason, setReason] = useState('');
  const { attempt, pending, error, setError, reauth } = useReauth();

  const close = () => {
    setDialog(null);
    setError(null);
    setReason('');
    setDays('30');
  };
  const done = () => {
    close();
    router.refresh();
  };

  if (!canChange) {
    return (
      <p className="muted">
        This membership has ended. Grant a new one from the Memberships page if the member should
        have Pro again.
      </p>
    );
  }

  const sendExtend = () => {
    const problem = validateExtend({ days, reason });
    if (problem) return setError(problem);
    attempt(() => extendMembershipAction(membershipId, { days, reason }), done);
  };
  const sendRevoke = () => {
    const problem = validateReason(reason);
    if (problem) return setError(problem);
    attempt(() => revokeMembershipAction(membershipId, reason), done);
  };

  return (
    <section className="card" aria-label="Actions" style={{ padding: 20 }}>
      <h2>Actions</h2>
      <div className="row-actions">
        <button
          type="button"
          className="button secondary"
          disabled={pending}
          onClick={() => {
            setError(null);
            setDialog('extend');
          }}
        >
          Extend
        </button>
        <button
          type="button"
          className="button danger"
          disabled={pending}
          onClick={() => {
            setError(null);
            setDialog('revoke');
          }}
        >
          End Pro now
        </button>
      </div>

      <FormDialog
        open={dialog === 'extend'}
        title="Extend this membership"
        submitLabel="Extend"
        pending={pending}
        error={dialog === 'extend' ? error : null}
        onCancel={close}
        onSubmit={sendExtend}
      >
        <label className="field">
          Days to add (1 to 366)
          <input
            className="input"
            inputMode="numeric"
            value={days}
            onChange={(e) => setDays(e.target.value)}
          />
        </label>
        <label className="field">
          Reason (recorded with your name)
          <textarea
            className="textarea"
            value={reason}
            maxLength={500}
            onChange={(e) => setReason(e.target.value)}
          />
        </label>
      </FormDialog>

      <FormDialog
        open={dialog === 'revoke'}
        title="End Pro now"
        submitLabel="End Pro"
        pending={pending}
        error={dialog === 'revoke' ? error : null}
        onCancel={close}
        onSubmit={sendRevoke}
      >
        <p className="muted" style={{ margin: 0 }}>
          Premium features close straight away and the member is told. Nothing is refunded here;
          refunds are done from Payments.
        </p>
        <label className="field">
          Reason (recorded with your name)
          <textarea
            className="textarea"
            value={reason}
            maxLength={500}
            onChange={(e) => setReason(e.target.value)}
          />
        </label>
      </FormDialog>

      <ReauthDialog {...reauth} />
    </section>
  );
}
