'use client';

import Link from 'next/link';
import { useActionState } from 'react';
import {
  resendAction,
  signInAction,
  signUpAction,
  verifyAction,
  type FormState,
} from '@/app/actions';

const initial: FormState = {};

function Status({ state }: { state: FormState }) {
  return (
    <div aria-live="polite">
      {state.error ? (
        <p className="error" role="alert">
          {state.error}
        </p>
      ) : null}
      {state.ok ? <p className="success">{state.ok}</p> : null}
    </div>
  );
}

export function SignInForm({ next }: { next: string }) {
  const [state, action, pending] = useActionState(signInAction, initial);
  return (
    <form className="form" action={action} noValidate>
      <input type="hidden" name="next" value={next} />
      <div className="field">
        <label htmlFor="email">Email address</label>
        <input id="email" name="email" type="email" autoComplete="email" required />
      </div>
      <div className="field">
        <label htmlFor="password">Password</label>
        <input id="password" name="password" type="password" autoComplete="current-password" required />
      </div>
      <Status state={state} />
      <button className="btn btn-primary" type="submit" disabled={pending}>
        {pending ? 'Signing in…' : 'Sign in'}
      </button>
    </form>
  );
}

export function SignUpForm() {
  const [state, action, pending] = useActionState(signUpAction, initial);
  return (
    <form className="form" action={action} noValidate>
      <div className="field">
        <label htmlFor="fullName">Full name</label>
        <input id="fullName" name="fullName" type="text" autoComplete="name" required />
      </div>
      <div className="field">
        <label htmlFor="email">Email address</label>
        <input id="email" name="email" type="email" autoComplete="email" required />
      </div>
      <div className="field">
        <label htmlFor="password">Password</label>
        <input id="password" name="password" type="password" autoComplete="new-password" minLength={8} required aria-describedby="pw-hint" />
        <span id="pw-hint" className="hint">
          At least 8 characters.
        </span>
      </div>
      <div className="check">
        <input id="terms" name="terms" type="checkbox" required />
        <label htmlFor="terms">
          I accept the <Link href="/legal/terms">terms of service</Link> and have read the{' '}
          <Link href="/legal/privacy">privacy notice</Link>.
        </label>
      </div>
      <Status state={state} />
      <button className="btn btn-primary" type="submit" disabled={pending}>
        {pending ? 'Creating your account…' : 'Create account'}
      </button>
    </form>
  );
}

export function VerifyForm({ email }: { email: string }) {
  const [state, action, pending] = useActionState(verifyAction, initial);
  const [resent, resend, resending] = useActionState(resendAction, initial);
  return (
    <>
      <form className="form" action={action} noValidate>
        <input type="hidden" name="email" value={email} />
        <div className="field">
          <label htmlFor="code">6-digit code</label>
          <input id="code" name="code" type="text" inputMode="numeric" autoComplete="one-time-code" maxLength={6} required />
          <span className="hint">We sent it to {email}.</span>
        </div>
        <Status state={state} />
        <button className="btn btn-primary" type="submit" disabled={pending}>
          {pending ? 'Checking…' : 'Verify and continue'}
        </button>
      </form>
      <form action={resend} style={{ marginTop: 16 }}>
        <input type="hidden" name="email" value={email} />
        <button className="link-button" type="submit" disabled={resending}>
          Send a new code
        </button>
        <Status state={resent} />
      </form>
    </>
  );
}
