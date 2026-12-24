'use client';
import { useEffect, useSyncExternalStore } from 'react';

const KEY = 'read-posts';
const CHANGED = 'read-posts-changed';

function subscribe(run: () => void) {
  window.addEventListener('storage', run);
  window.addEventListener(CHANGED, run);
  return () => {
    window.removeEventListener('storage', run);
    window.removeEventListener(CHANGED, run);
  };
}
function snapshot() {
  try { return localStorage.getItem(KEY) ?? ''; } catch { return ''; }
}

/** `[read]`, the way pacman marks packages you already have. Kept in this browser only. */
export function ReadMark({ id }: { id: string }) {
  const read = useSyncExternalStore(subscribe, snapshot, () => '').split(' ').includes(id);
  return read ? <span className="pkg-read"> [read]</span> : null;
}

/** Marks the post as read here and counts one anonymous read on the server. */
export function ReadBeacon({ id }: { id: string }) {
  useEffect(() => {
    const timer = setTimeout(() => {
      try {
        const seen = snapshot().split(' ').filter(Boolean);
        if (!seen.includes(id)) localStorage.setItem(KEY, [...seen, id].join(' '));
        window.dispatchEvent(new Event(CHANGED));
        const today = new Date().toISOString().slice(0, 10);
        if (sessionStorage.getItem(`hit:${id}`) === today) return;
        sessionStorage.setItem(`hit:${id}`, today);
      } catch { /* storage can be switched off; the read still counts */ }
      navigator.sendBeacon('/api/hit', id);
    }, 4000);
    return () => clearTimeout(timer);
  }, [id]);
  return null;
}
