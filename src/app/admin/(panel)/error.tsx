'use client';
export default function PanelError({ reset }: { reset: () => void }) {
  return (
    <>
      <div className="head"><h1>This screen failed to load</h1></div>
      <p>Your content is safe. The database may be waking up, so try again in a moment.</p>
      <button type="button" className="btn is-main" onClick={reset}>Try again</button>
    </>
  );
}
