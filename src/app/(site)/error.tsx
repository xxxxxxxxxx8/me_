'use client';
export default function SiteError({ reset }: { reset: () => void }) {
  return (
    <div className="page">
      <header className="page-head">
        <h1>This page failed to load</h1>
        <p>The fault is on this side, not yours. Trying again often helps.</p>
      </header>
      <button type="button" className="button is-red" onClick={reset}>Try again</button>
    </div>
  );
}
