'use client';
import { useId, useRef, useTransition } from 'react';

/** Asks once before something that cannot be undone. */
export function ConfirmButton({ label, title, text, confirm, action }: { label: string; title: string; text: string; confirm: string; action: () => Promise<void> }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const [busy, start] = useTransition();
  const id = useId();
  return (
    <>
      <button type="button" className="btn is-quiet is-danger" onClick={() => dialog.current?.showModal()}>{label}</button>
      <dialog ref={dialog} className="ask" aria-labelledby={`${id}-t`} aria-describedby={`${id}-d`}>
        <h2 id={`${id}-t`}>{title}</h2>
        <p id={`${id}-d`}>{text}</p>
        <div className="btns">
          <button type="button" className="btn is-quiet" autoFocus onClick={() => dialog.current?.close()}>Keep it</button>
          <button type="button" className="btn is-main" disabled={busy} onClick={() => start(action)}>{confirm}</button>
        </div>
      </dialog>
    </>
  );
}
