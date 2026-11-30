'use client';

import { useRouter } from 'next/navigation';
import { useState, useTransition } from 'react';
import { grantMembershipAction } from '@/app/membership-actions';
import { FormDialog } from '@/components/ui/form-dialog';
import { validateGrant } from '@/lib/membership';

/** Grants Pro to a member for 1 to 24 months, with a reason that is kept in the history and the audit log. */
export function GrantMembership() {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [userId, setUserId] = useState('');
  const [months, setMonths] = useState('1');
  const [reason, setReason] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [pending, start] = useTransition();

  const close = () => {
    setOpen(false);
    setError(null);
    setUserId('');
    setMonths('1');
    setReason('');
  };

  const submit = () => {
    const problem = validateGrant({ userId, months, reason });
    if (problem) return setError(problem);
    start(async () => {
      const res = await grantMembershipAction({ userId, months, reason });
      if (res.ok) {
        close();
        router.refresh();
      } else setError(res.error);
    });
  };

  return (
    <section className="card" aria-label="Grant Pro" style={{ padding: 20, marginBottom: 16 }}>
      <h2>Grant Pro</h2>
      <p className="muted">
        For partners, pilots and corrections. A member who already has Pro is extended instead.
      </p>
      <button
        type="button"
        className="button"
        onClick={() => {
          setError(null);
          setOpen(true);
        }}
      >
        Grant Pro to a member
      </button>
      <FormDialog
        open={open}
        title="Grant Pro"
        submitLabel="Grant Pro"
        pending={pending}
        error={error}
        onCancel={close}
        onSubmit={submit}
      >
        <label className="field">
          Member id (copy it from the member&apos;s page in Users)
          <input className="input" value={userId} onChange={(e) => setUserId(e.target.value)} />
        </label>
        <label className="field">
          Months (1 to 24)
          <input
            className="input"
            inputMode="numeric"
            value={months}
            onChange={(e) => setMonths(e.target.value)}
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
    </section>
  );
}
