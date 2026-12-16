'use client';

import { useRouter } from 'next/navigation';
import { useState, useTransition, type FormEvent } from 'react';
import { addPickAction } from '@/app/creative-economy-actions';
import { REASON_MIN, validatePickReason } from '@/lib/economy';

/** Feature a member: their handle and the reason in words. The reason is required and shown with them. */
export function PickForm() {
  const router = useRouter();
  const [handle, setHandle] = useState('');
  const [reason, setReason] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [done, setDone] = useState(false);
  const [pending, start] = useTransition();

  const submit = (e: FormEvent) => {
    e.preventDefault();
    setDone(false);
    const problem = validatePickReason(handle, reason);
    if (problem) return setError(problem);
    setError(null);
    start(async () => {
      const res = await addPickAction(handle, reason);
      if (res.ok) {
        setHandle('');
        setReason('');
        setDone(true);
        router.refresh();
      } else setError(res.error);
    });
  };

  return (
    <form
      className="card"
      aria-label="Feature a member"
      onSubmit={submit}
      noValidate
      style={{ padding: 20, display: 'grid', gap: 12 }}
    >
      <h2>Feature a member</h2>
      <label className="field">
        Member handle
        <input
          className="input"
          value={handle}
          maxLength={60}
          placeholder="@handle"
          onChange={(e) => setHandle(e.target.value)}
        />
      </label>
      <label className="field">
        Why they are featured
        <textarea
          className="textarea"
          rows={3}
          value={reason}
          maxLength={280}
          onChange={(e) => setReason(e.target.value)}
        />
        <span className="muted">
          At least {REASON_MIN} characters. Members see this beside the person, so describe the
          work, not a number.
        </span>
      </label>
      {error ? (
        <p className="alert" role="alert">
          {error}
        </p>
      ) : null}
      {done ? <p role="status">Added.</p> : null}
      <div className="row-actions">
        <button className="button" type="submit" disabled={pending}>
          {pending ? 'Adding…' : 'Add to rising talent'}
        </button>
      </div>
    </form>
  );
}
