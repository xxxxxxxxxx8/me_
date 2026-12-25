'use client';
import { useEffect, useRef, useState } from 'react';
import { END, LanguageModel, type Manifest, type Trace } from '@/demos/language-model/engine';

const TEXT = 'SQL injection\nAn SQL injection vulnerability in the login page allows remote attackers to execute arbitrary SQL commands via the username parameter.';
/** The drawing of the recurrent network: the share of its memory that each new token leaves to the older ones. */
const KEEP = 0.7;

/** looks[t][layer][head][j]: how much token t took from token j, measured in the model. */
type Reading = { ids: number[]; looks: Float32Array[][][]; best: [number, number] };

const show = (piece: string) => piece.replace(/\n/g, '⏎').replace(/ /g, '·');
const level = (w: number) => (w >= 0.5 ? 5 : w >= 0.25 ? 4 : w >= 0.12 ? 3 : w >= 0.05 ? 2 : w >= 0.015 ? 1 : 0);
const percent = (p: number) => (p >= 0.1 ? `${Math.round(p * 100)}%` : `${(p * 100).toFixed(1)}%`);

function read(model: LanguageModel): Reading {
  const ids = [END, ...model.tokenizer.encode(TEXT)], reader = model.read();
  const looks = ids.map((id) => {
    const trace = {} as Trace;
    reader.next(id, trace);
    return trace.layers.map((layer) => layer.looks);
  });
  // The head that reaches furthest back on average starts on screen.
  let best: [number, number] = [0, 0], far = -1;
  for (let n = 0; n < model.shape.layers; n++) {
    for (let h = 0; h < model.shape.heads; h++) {
      let sum = 0;
      looks.forEach((at, t) => at[n]![h]!.forEach((w, j) => { sum += w * (t - j); }));
      if (sum > far) { far = sum; best = [n, h]; }
    }
  }
  return { ids, looks, best };
}

/** The drawing: every step keeps 70% of the old memory and adds 30% of the new token. */
function memory(at: number) {
  return Array.from({ length: at + 1 }, (_, j) => (j === 0 ? KEEP ** at : (1 - KEEP) * KEEP ** (at - j)));
}

export function LlmHistoryDemo() {
  const [model, setModel] = useState<LanguageModel | null>(null);
  const [reading, setReading] = useState<Reading | null>(null);
  const [state, setState] = useState<'idle' | 'loading' | 'failed'>('idle');
  const [at, setAt] = useState(1);
  const [playing, setPlaying] = useState(false);
  const [pick, setPick] = useState<[number, number]>([0, 0]);
  const box = useRef<HTMLElement>(null);

  useEffect(() => {
    const saving = (navigator as Navigator & { connection?: { saveData?: boolean } }).connection?.saveData;
    if (saving || !box.current) return;
    const watch = new IntersectionObserver(([seen]) => {
      if (!seen?.isIntersecting) return;
      watch.disconnect();
      void load(true);
    }, { threshold: 0.25 });
    watch.observe(box.current);
    return () => watch.disconnect();
  }, []);

  useEffect(() => {
    if (!playing || !reading || at >= reading.ids.length - 1) return;
    const next = setTimeout(() => {
      if (at + 1 >= reading.ids.length - 1) setPlaying(false);
      setAt(at + 1);
    }, 650);
    return () => clearTimeout(next);
  }, [playing, at, reading]);

  async function load(auto = false) {
    setState('loading');
    try {
      const [manifest, file] = await Promise.all([
        fetch('/models/cve-lm.json').then((r) => (r.ok ? (r.json() as Promise<Manifest>) : Promise.reject(new Error(String(r.status))))),
        fetch('/models/cve-lm.bin').then((r) => (r.ok ? r.arrayBuffer() : Promise.reject(new Error(String(r.status))))),
      ]);
      const ready = new LanguageModel(manifest, file), done = read(ready);
      setModel(ready);
      setReading(done);
      setPick(done.best);
      setState('idle');
      if (auto && !matchMedia('(prefers-reduced-motion: reduce)').matches) setPlaying(true);
      else setAt(done.ids.length - 1);
    } catch {
      setState('failed');
    }
  }

  if (!model || !reading) {
    return (
      <section className="hist" aria-label="Two ways to read a sentence" ref={box}>
        <div className="hist-wait">
          <p>The same sentence, read the 2016 way and the way every GPT reads it. The right half is measured in my own small model, which this page loads: less than 1 MB.</p>
          {state === 'loading' ? <p className="lm-note" role="status">Loading the model.</p> : (
            <button type="button" className="button is-red" onClick={() => load(true)}>Load the model</button>
          )}
          {state === 'failed' ? <p className="lm-note" role="status">The model did not load. Check your connection and press the button again.</p> : null}
        </div>
      </section>
    );
  }

  const { vocab } = model.tokenizer, last = reading.ids.length - 1;
  const [layer, head] = pick;
  const looks = reading.looks[at]![layer]![head]!, kept = memory(at);
  const strongest = looks.reduce((b, w, j) => (w > looks[b]! ? j : b), 0);
  const word = (id: number) => (id === END ? 'end' : show(vocab[id]!));
  const chips = (share: ArrayLike<number>, label: string) => (
    <p className="hist-chips" aria-label={label}>
      {reading.ids.map((id, j) => (
        <span key={j} className={`lm-chip${j > at ? ' is-later' : ` a${level(share[j]!)}`}${j === at ? ' is-now' : ''}`} title={j <= at ? percent(share[j]!) : undefined}>
          {word(id)}
        </span>
      ))}
    </p>
  );

  return (
    <section className="hist" aria-label="Two ways to read a sentence" ref={box}>
      <div className="hist-panels">
        <div className="hist-panel">
          <h2>2016: one memory, passed along</h2>
          <p>A recurrent network reads one token, mixes it into its memory and passes the memory on to the next step. Whatever it wants to keep has to survive every step after it.</p>
          {chips(kept, 'How much of each token is left in the memory')}
          <p className="lm-note">A drawing: each step keeps 70% of the old memory. A real network learns what to keep, but it still has only this one memory.</p>
          <p className="hist-count"><strong>{at}</strong> steps one after the other, to get this far</p>
        </div>
        <div className="hist-panel">
          <h2>2017 to today: attention</h2>
          <p>The newest token looks straight at every token before it and takes what it needs, however far back. Measured in my model: layer {layer + 1}, head {head + 1}.</p>
          {chips(looks, 'How much the newest token takes from each token')}
          <p className="lm-note">
            Its strongest look goes {at - strongest === 0 ? 'to itself' : `${at - strongest} token${at - strongest === 1 ? '' : 's'} back, to "${word(reading.ids[strongest]!)}"`}.
            {strongest === 0 && at > 0 ? ' Heads often park their attention on the first token when nothing else is useful.' : ''}
          </p>
          <p className="hist-count"><strong>{model.shape.layers}</strong> steps one after the other, one per layer, for all tokens together</p>
        </div>
      </div>

      <div className="hist-controls">
        <button type="button" className="button is-red" onClick={() => { if (at >= last) setAt(1); setPlaying(!playing); }}>
          {playing ? 'Pause' : at >= last ? 'Read again' : 'Play'}
        </button>
        <label className="lm-field hist-place">
          <span>Token {at} of {last}</span>
          <input type="range" min={1} max={last} value={at} onChange={(e) => { setPlaying(false); setAt(Number(e.target.value)); }} />
        </label>
        <label className="lm-field">
          <span>Head</span>
          <select value={`${layer}-${head}`} onChange={(e) => setPick(e.target.value.split('-').map(Number) as [number, number])}>
            {Array.from({ length: model.shape.layers }, (_, n) => Array.from({ length: model.shape.heads }, (_, h) => (
              <option key={`${n}-${h}`} value={`${n}-${h}`}>Layer {n + 1}, head {h + 1}{n === reading.best[0] && h === reading.best[1] ? ', reaches furthest back' : ''}</option>
            )))}
          </select>
        </label>
      </div>
      <p className="lm-note hist-key">The brighter a token, the more of it the newest token can use. Faint tokens are not read yet.</p>
    </section>
  );
}
