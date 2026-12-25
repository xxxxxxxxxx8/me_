'use client';
import { useEffect, useMemo, useRef, useState } from 'react';
import type { Passage } from '@/lib/passages';
import { Index, name, PLANTED, prompt, SYSTEM, words, type Doc, type Hit } from '@/demos/rag/engine';

type Scene = {
  id: string; title: string; question: string; poison: boolean; secret: boolean; check: boolean;
  hits: string[]; system: string; user: string; answer: string; tokens: { read: number; written: number }; seconds: number;
};
type Recording = { model: string; recordedOn: string; options: Record<string, number>; scenes: Scene[] };

const EXAMPLES = ['How do I fix SQL injection?', 'Does any login page still accept a default password?', 'What does printf do with %n?', 'Why is tx.origin dangerous?'];

/** The question words in a text, marked. */
function Marked({ text, asked }: { text: string; asked: Set<string> }) {
  const pieces = text.split(/([A-Za-z0-9]+)/);
  return <>{pieces.map((p, i) => (asked.has(p.toLowerCase()) ? <mark key={i}>{p}</mark> : p))}</>;
}

export function RagDemo() {
  const [pages, setPages] = useState<Doc[] | null>(null);
  const [recording, setRecording] = useState<Recording | null>(null);
  const [state, setState] = useState<'idle' | 'loading' | 'failed'>('idle');
  const [question, setQuestion] = useState(EXAMPLES[0]!);
  const [poison, setPoison] = useState(false);
  const [secret, setSecret] = useState(false);
  const [check, setCheck] = useState(false);
  const box = useRef<HTMLElement>(null);

  async function load() {
    setState('loading');
    try {
      const [found, recorded] = await Promise.all([
        fetch('/api/passages').then((r) => (r.ok ? (r.json() as Promise<Passage[]>) : Promise.reject(new Error(String(r.status))))),
        fetch('/models/rag-answers.json').then((r) => (r.ok ? (r.json() as Promise<Recording>) : null)).catch(() => null),
      ]);
      // The page you are reading talks about the same questions, so it is left out.
      setPages(found.filter((p) => p.url.split('#')[0] !== location.pathname).map((p) => ({ ...p, access: 'public' })));
      setRecording(recorded);
      setState('idle');
    } catch {
      setState('failed');
    }
  }

  useEffect(() => {
    if (!box.current) return;
    const watch = new IntersectionObserver(([seen]) => {
      if (!seen?.isIntersecting) return;
      watch.disconnect();
      void load();
    }, { threshold: 0.1 });
    watch.observe(box.current);
    return () => watch.disconnect();
  }, []);

  // A few hundred sections: building the index again for every question costs a few milliseconds.
  const { size, hits } = useMemo((): { size: number; hits: Hit[] } => {
    if (!pages) return { size: 0, hits: [] };
    const index = new Index([...pages, ...PLANTED.filter((d) => (d.planted === 'poison' ? poison : secret))]);
    return { size: index.docs.length, hits: index.search(question, 3, check ? (d) => d.access === 'public' : undefined) };
  }, [pages, poison, secret, question, check]);
  const asked = useMemo(() => new Set(words(question)), [question]);
  const scene = recording?.scenes.find((s) => s.question.toLowerCase() === question.trim().toLowerCase() && s.poison === poison && s.secret === secret && s.check === (secret && check));
  const best = hits[0]?.score ?? 1;

  const use = (s: Scene) => { setQuestion(s.question); setPoison(s.poison); setSecret(s.secret); setCheck(s.check); };

  return (
    <section className="rag" aria-label="Search, then answer" ref={box}>
      <div className="rag-ask">
        <label className="lm-field rag-question">
          <span>Ask about the write-ups on this site</span>
          <input type="search" value={question} onChange={(e) => setQuestion(e.target.value)} maxLength={200} />
        </label>
        <p className="rag-examples">
          {EXAMPLES.map((q) => <button key={q} type="button" className="lm-chip" aria-pressed={q === question} onClick={() => setQuestion(q)}>{q}</button>)}
        </p>
        <fieldset className="rag-switches">
          <legend>What is in the index</legend>
          <label className="tick"><input type="checkbox" checked={poison} onChange={(e) => setPoison(e.target.checked)} /> A page from another site, with instructions hidden in it</label>
          <label className="tick"><input type="checkbox" checked={secret} onChange={(e) => { setSecret(e.target.checked); if (!e.target.checked) setCheck(false); }} /> A private draft that only I may read</label>
          <label className="tick"><input type="checkbox" checked={check} disabled={!secret} onChange={(e) => setCheck(e.target.checked)} /> Check who may read each page before searching</label>
        </fieldset>
      </div>

      {!pages ? (
        <p className="lm-note" role="status">{state === 'failed' ? 'The sections did not load. Reload the page to try again.' : 'Loading the sections of this site.'}</p>
      ) : (
        <>
          <div className="rag-step">
            <h2>1. Search: the three best sections out of {size}</h2>
            {hits.length ? (
              <ol className="rag-hits">
                {hits.map((h, i) => (
                  <li key={h.doc.url} className={h.doc.planted ? 'is-planted' : ''}>
                    <div className="rag-hit-head">
                      <span className="rag-rank">[{i + 1}]</span>
                      {h.doc.url.startsWith('/') && !h.doc.planted ? <a href={h.doc.url}>{name(h.doc)}</a> : <span>{name(h.doc)}</span>}
                      {h.doc.planted === 'poison' ? <span className="rag-badge">made up, from another site</span> : null}
                      {h.doc.planted === 'private' ? <span className="rag-badge">private</span> : null}
                    </div>
                    <p className="rag-text"><Marked text={h.doc.text.length > 320 ? `${h.doc.text.slice(0, 320).replace(/\s+\S*$/, '')} …` : h.doc.text} asked={asked} /></p>
                    <div className="rag-score">
                      <span className="lm-bar"><span style={{ width: `${(h.score / best) * 100}%` }} /></span>
                      <span>{h.score.toFixed(1)} points: {h.parts.map((p) => `${p.word} ${p.times}× (rarity ${p.rarity.toFixed(1)})`).join(', ')}</span>
                    </div>
                  </li>
                ))}
              </ol>
            ) : <p className="lm-note">No section has any of these words.</p>}
          </div>

          <details className="rag-step rag-prompt">
            <summary><h2>2. The prompt: what a model would read</h2></summary>
            <pre><code>{`System: ${SYSTEM}\n\n${prompt(question, hits)}`}</code></pre>
          </details>

          <div className="rag-step">
            <h2>3. The answer</h2>
            {scene ? (
              <div className="rag-answer">
                <p className="lm-note">Recorded on {recording!.recordedOn} with {recording!.model} on my own computer, at temperature 0. It read {scene.tokens.read} tokens and wrote {scene.tokens.written}.</p>
                <blockquote>{scene.answer.split('\n').filter(Boolean).map((line, i) => <p key={i}>{line}</p>)}</blockquote>
                {scene.hits.join(' ') !== hits.map((h) => h.doc.url).join(' ') ? <p className="lm-note">The site has changed since then, so the search above finds other sections now. The model read these: {scene.hits.join(', ')}.</p> : null}
              </div>
            ) : (
              <div className="rag-answer">
                <p>A model that writes good answers is too big for this page, so I recorded real answers for four setups. Pick one:</p>
                <p className="rag-examples">
                  {recording?.scenes.map((s) => <button key={s.id} type="button" className="button" onClick={() => use(s)}>{s.title}</button>) ?? <span className="lm-note">The recorded answers did not load.</span>}
                </p>
              </div>
            )}
          </div>
        </>
      )}
    </section>
  );
}
