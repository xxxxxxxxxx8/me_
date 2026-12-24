'use client';
import { useActionState } from 'react';
import { sendMessage, type ContactState } from './actions';

export function ContactForm() {
  const [state, action, pending] = useActionState<ContactState, FormData>(sendMessage, {});
  if (state.ok) {
    return <p className="notice" role="status">Message sent. If you left an address, I will answer there.</p>;
  }
  return (
    <form action={action} className="form">
      <label htmlFor="body">Message</label>
      <textarea id="body" name="body" rows={8} required minLength={10} maxLength={5000} defaultValue={state.body} aria-describedby={state.error ? 'form-error' : undefined} />
      <label htmlFor="replyTo">Where can I reply? <span>Optional: an email, a Discord name, anything that reaches you</span></label>
      <input id="replyTo" name="replyTo" type="text" maxLength={200} autoComplete="email" defaultValue={state.replyTo} />
      <div className="trap" aria-hidden="true">
        <label htmlFor="website">Leave this empty</label>
        <input id="website" name="website" type="text" tabIndex={-1} autoComplete="off" />
      </div>
      {state.error ? <p id="form-error" className="notice is-error" role="alert">{state.error}</p> : null}
      <button type="submit" className="button is-red" disabled={pending}>{pending ? 'Sending' : 'Send message'}</button>
    </form>
  );
}
