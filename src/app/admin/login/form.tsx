'use client';
import { useActionState } from 'react';
import { signInAction } from '../actions';

export function LoginForm({ code }: { code: boolean }) {
  const [state, action, busy] = useActionState(signInAction, undefined);
  return (
    <form action={action} className="stack-form">
      <label className="field"><span>Password</span><input name="password" type="password" autoComplete="current-password" required autoFocus /></label>
      {code ? (
        <label className="field"><span>Code from your authenticator app</span><input name="code" inputMode="numeric" autoComplete="one-time-code" pattern="[0-9 ]{6,7}" title="Six digits" required /></label>
      ) : null}
      {state?.error ? <p className="note is-bad" role="alert">{state.error}</p> : null}
      <button className="btn is-main" disabled={busy}>{busy ? 'Signing in' : 'Sign in'}</button>
    </form>
  );
}
