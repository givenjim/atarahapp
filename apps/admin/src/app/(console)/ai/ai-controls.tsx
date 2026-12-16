'use client';

import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { setAiFlagAction, setAiLimitsAction } from '@/app/ai-actions';
import { ReauthDialog } from '@/components/ui/reauth-dialog';
import { useReauth } from '@/components/ui/use-reauth';
import { capabilityLabel, LIMIT_FIELDS, limitsToForm, type AiFlag, type AiLimits } from '@/lib/ai';

/** One AI switch: the master switch or a capability's kill switch. Changing it needs a fresh authenticator code. */
export function AiFlagSwitch({ flag }: { flag: AiFlag }) {
  const router = useRouter();
  const { attempt, pending, error, reauth } = useReauth();
  const next = !flag.enabled;
  const what = flag.capabilities.length
    ? flag.capabilities.map(capabilityLabel).join(', ')
    : 'Every AI feature (master switch)';
  return (
    <div className="switch-row">
      <div>
        <strong id={`ai-flag-${flag.key}`}>{what}</strong>
        <div className="muted">
          {flag.key} · {flag.description}
        </div>
        {error ? (
          <p className="alert" role="alert" style={{ margin: '8px 0 0' }}>
            {error}
          </p>
        ) : null}
      </div>
      <div className="row-actions">
        <span className={`pill ${flag.enabled ? 'success' : 'muted'}`}>
          {flag.enabled ? 'On' : 'Off'}
        </span>
        <button
          type="button"
          className="button secondary small"
          aria-describedby={`ai-flag-${flag.key}`}
          disabled={pending}
          onClick={() =>
            attempt(
              () => setAiFlagAction(flag.key, next),
              () => router.refresh(),
            )
          }
        >
          {next ? 'Turn on' : 'Turn off'}
        </button>
      </div>
      <ReauthDialog {...reauth} />
    </div>
  );
}

/** Rate limits and per-plan monthly caps. Stored in platform settings; the API re-validates every number. */
export function LimitsForm({ limits }: { limits: AiLimits }) {
  const router = useRouter();
  const [form, setForm] = useState(limitsToForm(limits));
  const { attempt, pending, error, setError, reauth } = useReauth();
  const [saved, setSaved] = useState(false);
  return (
    <form
      className="stack"
      style={{ padding: 16 }}
      onSubmit={(e) => {
        e.preventDefault();
        setError(null);
        setSaved(false);
        attempt(
          () => setAiLimitsAction(form),
          () => {
            setSaved(true);
            router.refresh();
          },
        );
      }}
    >
      {LIMIT_FIELDS.map((f) => (
        <label key={f.key} className="field">
          {f.label}
          <input
            className="input"
            type="number"
            inputMode="numeric"
            min={f.min}
            max={f.max}
            step={1}
            value={form[f.key]}
            onChange={(e) => setForm({ ...form, [f.key]: e.target.value })}
          />
        </label>
      ))}
      <label className="field">
        <span>
          <input
            type="checkbox"
            checked={form.debugRetention}
            onChange={(e) => setForm({ ...form, debugRetention: e.target.checked })}
          />{' '}
          Keep prompts and outputs for 7 days (development only)
        </span>
        <span className="muted">
          Ignored in staging and production, where no prompt or output is ever stored.
          {limits.debugRetention && !limits.debugRetentionEffective
            ? ' It is switched on here but has no effect in this environment.'
            : ''}
        </span>
      </label>
      {error ? (
        <p className="alert" role="alert">
          {error}
        </p>
      ) : null}
      {saved ? (
        <p className="notice" role="status">
          Saved.
        </p>
      ) : null}
      <div>
        <button type="submit" className="button" disabled={pending}>
          {pending ? 'Saving…' : 'Save limits'}
        </button>
      </div>
      <ReauthDialog {...reauth} />
    </form>
  );
}
