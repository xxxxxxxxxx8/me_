'use client';
export const OPEN_SEARCH = 'open-search';

/** Looks like the shell prompt it is named after; opens the search. */
export function Prompt({ label = 'search the write-ups' }: { label?: string }) {
  return (
    <button type="button" className="prompt" onClick={() => window.dispatchEvent(new Event(OPEN_SEARCH))}>
      <span className="prompt-ps" aria-hidden="true">[ cipher ~ ]$</span>
      <span>{label}</span>
      <span className="prompt-cursor" aria-hidden="true" />
      <kbd aria-hidden="true">/</kbd>
    </button>
  );
}
