'use client';
import { useState } from 'react';

export function CopyButton() {
  const [state, setState] = useState<'idle' | 'done' | 'failed'>('idle');
  return (
    <button
      type="button" className="copy"
      onClick={async (e) => {
        const code = e.currentTarget.closest('figure')?.querySelector('pre')?.innerText ?? '';
        try {
          await navigator.clipboard.writeText(code);
          setState('done');
        } catch {
          setState('failed');
        }
        setTimeout(() => setState('idle'), 1800);
      }}
    >
      <span aria-live="polite">{{ idle: 'Copy', done: 'Copied', failed: 'Select and copy by hand' }[state]}</span>
    </button>
  );
}
