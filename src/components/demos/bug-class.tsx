'use client';
import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { BugClassifier, type Manifest, type Reading } from '@/demos/bug-class/engine';
import './bug-class.css';

const TOP = 5;
const percent = (p: number) => (p >= 0.1 ? `${Math.round(p * 100)}%` : p >= 0.001 ? `${(p * 100).toFixed(1)}%` : '<0.1%');
const signed = (v: number) => `${v < 0 ? '-' : '+'}${Math.abs(v).toFixed(2)}`;

/** Three steps of colour each way. A push is in score points: +1 makes the class about 2.7 times likelier than without that word. */
function level(push: number): string {
  const size = Math.abs(push), step = size >= 1 ? 3 : size >= 0.4 ? 2 : size >= 0.15 ? 1 : 0;
  return step === 0 ? 'is-zero' : `is-${push > 0 ? 'up' : 'down'}${step}`;
}

export function BugClassDemo() {
  const [model, setModel] = useState<BugClassifier | null>(null);
  const [state, setState] = useState<'idle' | 'loading' | 'failed'>('idle');
  const [text, setText] = useState('');
  const [chosen, setChosen] = useState<string | null>(null);
  const [editing, setEditing] = useState(false);
  const [focus, setFocus] = useState<number | null>(null);
  const box = useRef<HTMLElement>(null);

  // The model loads the first time the demo comes into view, unless the visitor saves data.
  useEffect(() => {
    const saving = (navigator as Navigator & { connection?: { saveData?: boolean } }).connection?.saveData;
    if (saving || !box.current) return;
    const watch = new IntersectionObserver(([seen]) => {
      if (!seen?.isIntersecting) return;
      watch.disconnect();
      void load();
    }, { threshold: 0.2 });
    watch.observe(box.current);
    return () => watch.disconnect();
  }, []);

  async function load() {
    setState('loading');
    try {
      const [manifest, file] = await Promise.all([
        fetch('/models/bug-class.json').then((r) => (r.ok ? (r.json() as Promise<Manifest>) : Promise.reject(new Error(String(r.status))))),
        fetch('/models/bug-class.bin').then((r) => (r.ok ? r.arrayBuffer() : Promise.reject(new Error(String(r.status))))),
      ]);
      const ready = new BugClassifier(manifest, file), first = ready.examples[0];
      setModel(ready);
      setState('idle');
      if (first) { setText(first.text); setChosen(first.id); }
    } catch {
      setState('failed');
    }
  }

  const reading = useMemo(() => (model ? model.read(text) : null), [model, text]);
  const example = model?.examples.find((e) => e.id === chosen);

  function pick(id: string | null) {
    const e = model?.examples.find((x) => x.id === id);
    setChosen(id);
    setText(e ? e.text : '');
    setEditing(!e);
    setFocus(null);
  }

  return (
    <section className="bc" aria-label="The model, live" ref={box}>
      <div className="bc-pick">
        <p className="bc-label">Real CVEs from 2026, a year the model never saw</p>
        {model ? (
          <ul>
            {model.examples.map((e) => (
              <li key={e.id}>
                <button type="button" className={`bc-example${e.id === chosen ? ' is-chosen' : ''}`} aria-pressed={e.id === chosen} onClick={() => pick(e.id)}>
                  <span>{e.id}</span><small>{e.label}</small>
                </button>
              </li>
            ))}
            <li>
              <button type="button" className={`bc-example${chosen === null ? ' is-chosen' : ''}`} aria-pressed={chosen === null} onClick={() => pick(null)}>
                <span>Your own text</span><small>Write or paste one</small>
              </button>
            </li>
          </ul>
        ) : <p className="bc-note">They appear when the model is loaded.</p>}
      </div>
      <div className="bc-panel">
        <div className="bc-head">
          <p className="pkg-line">
            {!model ? <><span className="pkg-repo">bug-class</span> <span className="pkg-groups">(21 classes, 8,000 words and pairs)</span></>
              : example ? <><span className="pkg-repo">{example.id}</span> <span className="pkg-groups">(NVD: {example.label}, {example.cwe.join(', ')})</span></>
              : <span className="pkg-name">Your own text</span>}
          </p>
          {model ? <button type="button" className="bc-small" onClick={() => setEditing(!editing)} aria-expanded={editing}>{editing ? 'Close the editor' : 'Edit the text'}</button> : null}
        </div>
        {!model ? (
          <div className="bc-empty">
            <p>A model I trained on 150,893 CVE descriptions from 2016 to 2025 reads a description and names its bug class. It runs in your browser: the download is about 0.3 MB, and nothing you type leaves the page.</p>
            {state === 'loading' ? <p className="bc-note" role="status">Loading the model.</p> : (
              <button type="button" className="button is-red" onClick={() => void load()}>Load the model</button>
            )}
            {state === 'failed' ? <p className="bc-note" role="status">The model did not load. Check your connection and press the button again.</p> : null}
          </div>
        ) : (
          <>
            {editing ? (
              <label className="bc-input">
                <span className="sr-only">A CVE description</span>
                <textarea value={text} rows={6} spellCheck={false} placeholder="Paste or write a CVE description, in English." onChange={(e) => { setText(e.target.value); setChosen(null); setFocus(null); }} />
              </label>
            ) : null}
            {reading && text.trim() ? <Colours model={model} reading={reading} text={text} k={focus ?? reading.order[0]!} />
              : <p className="bc-note">Write or paste a CVE description. The chances change as you type.</p>}
          </>
        )}
      </div>

      {model && reading && text.trim() ? <Answer model={model} reading={reading} focus={focus ?? reading.order[0]!} truth={example?.label} choose={setFocus} /> : null}
    </section>
  );
}

/** The text itself, every word on the colour of its push towards class k. Words that hardly push, or that the model doesn't know, stay grey. */
function Colours({ model, reading, text, k }: { model: BugClassifier; reading: Reading; text: string; k: number }) {
  const pushes = model.pushes(reading, k);
  const parts: ReactNode[] = [];
  let at = 0;
  reading.words.forEach((w, i) => {
    if (w.start > at) parts.push(text.slice(at, w.start));
    const known = reading.single[i]! >= 0 || (reading.pair[i - 1] ?? -1) >= 0 || (reading.pair[i] ?? -1) >= 0;
    parts.push(known ? <span key={i} className={`bc-w ${level(pushes[i]!)}`} title={signed(pushes[i]!)}>{text.slice(w.start, w.end)}</span> : text.slice(w.start, w.end));
    at = w.end;
  });
  parts.push(text.slice(at));
  return (
    <div className="bc-reading">
      <p className="bc-text" aria-label={`The text, coloured by how much each word pushed it towards ${model.classes[k]}`}>{parts}</p>
      <div className="bc-key">
        <p className="bc-scale" aria-hidden="true">
          <span className="bc-w is-down3">against</span><span className="bc-w is-down2" /><span className="bc-w is-down1" />
          <span className="bc-w is-zero">hardly</span>
          <span className="bc-w is-up1" /><span className="bc-w is-up2" /><span className="bc-w is-up3">for</span>
        </p>
        <p className="bc-note">Blue words pushed the text away from {model.classes[k]}, red ones towards it. Grey ones hardly moved it, or the model doesn&apos;t know them.</p>
      </div>
    </div>
  );
}

/** The chances, and the words behind the chosen class. */
function Answer({ model, reading, focus, truth, choose }: { model: BugClassifier; reading: Reading; focus: number; truth?: string; choose: (k: number) => void }) {
  const top = reading.order.slice(0, TOP), guess = model.classes[top[0]!]!;
  const rest = 1 - top.reduce((s, k) => s + reading.chances[k]!, 0);
  const { up, down } = model.strongest(reading, focus);
  return (
    <div className="bc-out">
      <div className="bc-chances">
        <h2>{reading.terms.length ? `It says ${guess}` : 'It knows none of these words'}</h2>
        <p className="bc-note" role="status">
          {!reading.terms.length ? 'With nothing to go on it can only fall back on how common each class was in training.'
            : truth === undefined ? `${reading.words.length} words, ${reading.terms.length} of its features found.`
            : truth === guess ? 'NVD agrees.' : `NVD says ${truth}.`}
        </p>
        <ol className="bc-bars">
          {top.map((k) => (
            <li key={k}>
              <button type="button" className={k === focus ? 'is-focus' : ''} aria-pressed={k === focus} onClick={() => choose(k)}>
                <span className="bc-class">{model.classes[k]}</span>
                <span className="bc-bar"><span style={{ width: `${reading.chances[k]! * 100}%` }} /></span>
                <span className="bc-share">{percent(reading.chances[k]!)}</span>
              </button>
            </li>
          ))}
        </ol>
        <p className="bc-note">The other {model.classes.length - TOP} classes together: {percent(Math.max(0, rest))}. Click a class to colour the words for it.</p>
      </div>
      <div className="bc-why">
        <h2>What pushed it towards {model.classes[focus]}</h2>
        <p className="bc-note">Each feature adds its value times its weight for the class to the score. These are the biggest parts. In the text, a part is shared among the places where its words stand.</p>
        <div className="bc-lists">
          <List title="For" items={up} />
          <List title="Against" items={down} />
        </div>
      </div>
    </div>
  );
}

function List({ title, items }: { title: string; items: [string, number][] }) {
  return (
    <div>
      <h3>{title}</h3>
      {items.length ? (
        <ol className="bc-terms">
          {items.map(([term, push]) => <li key={term}><span className={`bc-w ${level(push)}`}>{term}</span><span>{signed(push)}</span></li>)}
        </ol>
      ) : <p className="bc-note">Nothing.</p>}
    </div>
  );
}
