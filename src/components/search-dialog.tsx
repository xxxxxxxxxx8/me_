'use client';
import { useRouter } from 'next/navigation';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { OPEN_SEARCH } from './prompt';

type Item = { url: string; repo: string; name: string; title: string; summary: string; tags: string[] };

const fold = (s: string) => s.normalize('NFKD').replace(/\p{M}/gu, '').toLowerCase();

/** People who type `pacman -Ss jwt` get what they expect. */
const clean = (q: string) => fold(q.replace(/^\s*(sudo\s+)?(pacman|yay|paru)\s+-\S+\s*/i, '')).split(/\s+/).filter(Boolean);

function search(items: Item[], query: string): Item[] {
  const words = clean(query);
  if (!words.length) return items;
  return items
    .map((item) => {
      const [title, name, tags, summary] = [item.title, `${item.repo}/${item.name}`, item.tags.join(' '), item.summary].map(fold) as [string, string, string, string];
      let score = 0;
      for (const w of words) {
        const hit = (title.includes(w) ? 4 : 0) + (tags.includes(w) ? 3 : 0) + (name.includes(w) ? 3 : 0) + (summary.includes(w) ? 1 : 0);
        if (!hit) return { item, score: 0 };
        score += hit;
      }
      return { item, score };
    })
    .filter((r) => r.score > 0)
    .sort((a, b) => b.score - a.score)
    .map((r) => r.item);
}

const isTyping = (t: EventTarget | null) => t instanceof HTMLElement && (t.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName));

export function SearchDialog() {
  const router = useRouter();
  const dialog = useRef<HTMLDialogElement>(null);
  const [items, setItems] = useState<Item[] | null>(null);
  const [failed, setFailed] = useState(false);
  const [query, setQuery] = useState('');
  const [active, setActive] = useState(0);

  const open = useCallback(async () => {
    if (!dialog.current || dialog.current.open) return;
    dialog.current.showModal();
    setFailed(false);
    try {
      const response = await fetch('/api/index');
      if (!response.ok) throw new Error(String(response.status));
      setItems(await response.json());
    } catch {
      setFailed(true);
    }
  }, []);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const slash = e.key === '/' && !e.ctrlKey && !e.metaKey && !e.altKey && !isTyping(e.target);
      const ctrlK = e.key.toLowerCase() === 'k' && (e.ctrlKey || e.metaKey);
      if (!slash && !ctrlK) return;
      e.preventDefault();
      void open();
    };
    const onOpen = () => void open();
    window.addEventListener('keydown', onKey);
    window.addEventListener(OPEN_SEARCH, onOpen);
    return () => {
      window.removeEventListener('keydown', onKey);
      window.removeEventListener(OPEN_SEARCH, onOpen);
    };
  }, [open]);

  const results = useMemo(() => search(items ?? [], query), [items, query]);
  const current = Math.min(active, Math.max(0, results.length - 1));
  const go = (item?: Item) => {
    if (!item) return;
    dialog.current?.close();
    router.push(item.url);
  };

  return (
    <dialog
      ref={dialog} className="find" aria-label="Search"
      onClose={() => { setQuery(''); setActive(0); }}
      onClick={(e) => e.target === e.currentTarget && e.currentTarget.close()}
    >
      <div className="find-body">
        <picture className="cutin">
          <source type="image/avif" srcSet="/art/eyes.avif" />
          <img src="/art/eyes.webp" width={1240} height={300} alt="" loading="lazy" />
        </picture>
        <div className="find-line">
          <label htmlFor="find-input" className="prompt-ps">[ cipher ~ ]$</label>
          <input
            id="find-input" type="text" role="combobox" autoComplete="off" autoCapitalize="none" spellCheck={false} autoFocus
            aria-label="Search write-ups and projects" aria-expanded={results.length > 0} aria-controls="find-results" aria-autocomplete="list"
            aria-activedescendant={results[current] ? `find-${current}` : undefined}
            placeholder="ssrf, coupon, saml" value={query}
            onChange={(e) => { setQuery(e.target.value); setActive(0); }}
            onKeyDown={(e) => {
              if (e.key === 'ArrowDown') { e.preventDefault(); setActive(Math.min(current + 1, results.length - 1)); }
              if (e.key === 'ArrowUp') { e.preventDefault(); setActive(Math.max(current - 1, 0)); }
              if (e.key === 'Enter') { e.preventDefault(); go(results[current]); }
            }}
          />
          <button type="button" className="find-close" onClick={() => dialog.current?.close()}>Close</button>
        </div>
        <ul id="find-results" role="listbox" aria-label="Results" className="find-results">
          {results.map((item, i) => (
            <li
              key={item.url} id={`find-${i}`} role="option" aria-selected={i === current} className="find-item"
              ref={i === current ? (el) => el?.scrollIntoView({ block: 'nearest' }) : undefined}
              onPointerMove={() => i !== current && setActive(i)} onClick={() => go(item)}
            >
              <span className="pkg-line"><span className="pkg-repo">{item.repo}/</span><span className="pkg-name">{item.name}</span></span>
              <span className="find-title">{item.title}</span>
            </li>
          ))}
        </ul>
        <p className="find-note" role="status">
          {failed ? 'The search list did not load. Check your connection and open the search again.'
            : items && !results.length ? `Nothing matches "${query}". Try one word, such as a bug class or a CVE number.`
            : items ? `${results.length} ${results.length === 1 ? 'result' : 'results'}` : 'Loading'}
        </p>
      </div>
    </dialog>
  );
}
