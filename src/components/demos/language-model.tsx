'use client';
import { useEffect, useRef, useState } from 'react';
import { choose, END, LanguageModel, ranked, type Manifest, type Trace } from '@/demos/language-model/engine';

/** The first line of every description the model read. "Vulnerability" stands for all the others. */
const KINDS = [
  'Vulnerability', 'Cross-site scripting', 'SQL injection', 'Command injection', 'Code injection', 'Path traversal', 'Cross-site request forgery',
  'Broken access control', 'Broken sign-in', 'Information leak', 'Server-side request forgery', 'File upload', 'Unsafe deserialization',
  'Open redirect', 'XML external entity', 'Buffer overflow', 'Out-of-bounds read', 'Use after free', 'Null pointer', 'Integer overflow',
  'Race condition', 'Denial of service',
];

/** One choice: what the model saw inside, the chance of every token, the dice and the winner. */
type Step = { at: number; trace: Trace; chances: Float32Array; heat: number; roll: number; token: number };
type Run = { kind: string; prompt: number; ids: number[]; steps: Step[]; done: boolean };

/** The stages of one choice, in the order the model goes through them. */
const STAGES = ['tokens', 'numbers', 'layer 1', 'layer 2', 'layer 3', 'layer 4', 'scores', 'dice'] as const;
const WINDOW = 12;

const sleep = (ms: number) => new Promise((done) => setTimeout(done, ms));
const show = (piece: string) => piece.replace(/\n/g, '⏎').replace(/^ /, '·').replace(/ /g, '·') || '∅';
const percent = (p: number) => (p >= 0.1 ? `${Math.round(p * 100)}%` : p >= 0.001 ? `${(p * 100).toFixed(1)}%` : '<0.1%');

export function LanguageModelDemo() {
  const [model, setModel] = useState<LanguageModel | null>(null);
  const [state, setState] = useState<'idle' | 'loading' | 'failed'>('idle');
  const [kind, setKind] = useState('SQL injection');
  const [heat, setHeat] = useState(0.8);
  const [run, setRun] = useState<Run | null>(null);
  const [seen, setSeen] = useState(0);
  const [stage, setStage] = useState<number>(STAGES.length);
  const [busy, setBusy] = useState<'fast' | 'slow' | null>(null);
  const [chips, setChips] = useState(true);
  const job = useRef(0), box = useRef<HTMLElement>(null);

  // The first time the demo comes into view, it loads and writes one description by itself, unless the visitor saves data.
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
    // eslint-disable-next-line react-hooks/exhaustive-deps -- runs once, on purpose
  }, []);
  useEffect(() => () => { job.current++; }, []); // a page change stops the writing

  async function load(auto = false) {
    setState('loading');
    try {
      const [manifest, file] = await Promise.all([
        fetch('/models/cve-lm.json').then((r) => (r.ok ? (r.json() as Promise<Manifest>) : Promise.reject(new Error(String(r.status))))),
        fetch('/models/cve-lm.bin').then((r) => (r.ok ? r.arrayBuffer() : Promise.reject(new Error(String(r.status))))),
      ]);
      const ready = new LanguageModel(manifest, file);
      setModel(ready);
      setState('idle');
      if (auto) void write(false, ready, true);
    } catch {
      setState('failed');
    }
  }

  /** Writes one description. Slow: every choice is shown stage by stage. Reveal: afterwards, the first choice opens stage by stage. */
  async function write(slow: boolean, using = model, reveal = false) {
    if (!using) return;
    const mine = ++job.current, still = matchMedia('(prefers-reduced-motion: reduce)').matches;
    const wait = (ms: number) => (still ? Promise.resolve() : sleep(ms));
    const reader = using.read();
    // Every description in the training data came after the end mark of the one before it.
    const prompt = [END, ...using.tokenizer.encode(`${kind}\n`)];
    for (const id of prompt.slice(0, -1)) reader.next(id);
    let ids = prompt, steps: Step[] = [], last = prompt.at(-1)!;
    setBusy(slow ? 'slow' : 'fast');
    while (job.current === mine) {
      const trace = {} as Trace, scores = reader.next(last, trace), roll = Math.random();
      const step: Step = { at: ids.length - 1, trace, heat, roll, ...choose(scores, heat, roll) };
      steps = [...steps, step];
      const done = step.token === END || ids.length + 1 >= using.shape.context;
      if (slow) {
        // The new choice is shown stage by stage, and only then does the token join the text.
        setRun({ kind, prompt: prompt.length, ids, steps, done: false });
        setSeen(steps.length - 1);
        for (let s = 0; s <= STAGES.length; s++) {
          setStage(s);
          await wait(s < 2 ? 900 : 1100);
          if (job.current !== mine) return;
        }
      }
      if (!done) { ids = [...ids, step.token]; last = step.token; }
      setRun({ kind, prompt: prompt.length, ids, steps, done });
      setSeen(steps.length - 1);
      setStage(STAGES.length);
      if (done) break;
      await wait(slow ? 500 : 28);
    }
    if (job.current !== mine) return;
    setBusy(null);
    if (!slow) {
      setSeen(0);
      for (let s = reveal && !still ? 0 : STAGES.length; s <= STAGES.length && job.current === mine; s++) {
        setStage(s);
        await sleep(420);
      }
    }
  }

  const stop = () => { job.current++; setBusy(null); setStage(STAGES.length); };

  const step = run?.steps[seen];
  const chosen = (k: number) => run!.ids[run!.prompt + k];
  const word = (id: number) => (model ? model.tokenizer.vocab[id]! : '');
  return (
    <section className="lm" aria-label="The model, live" ref={box}>
      <div className="lm-top">
        <div className="lm-text">
          <div className="lm-text-head">
            <p className="pkg-line"><span className="pkg-repo">CVE-2026-</span><span className="pkg-name">MADE-UP</span> <span className="pkg-groups">({run ? run.kind : kind})</span></p>
            {model ? <label className="tick"><input type="checkbox" checked={chips} onChange={(e) => setChips(e.target.checked)} /> Show the tokens</label> : null}
          </div>
          {!run ? (
            <div className="lm-empty">
              <p>A model I trained on 200,000 CVE descriptions writes a new one here, in your browser. It is a download of less than 1 MB, and nothing you do here leaves the page.</p>
              {state === 'loading' ? <p className="lm-note" role="status">Loading the model.</p> : model ? null : (
                <button type="button" className="button is-red" onClick={() => load(true)}>Load the model</button>
              )}
              {state === 'failed' ? <p className="lm-note" role="status">The model did not load. Check your connection and press the button again.</p> : null}
            </div>
          ) : chips ? (
            <p className="lm-chips">
              {run.steps.map((s, k) => (s.token === END || k + run.prompt >= run.ids.length ? null : (
                <button
                  type="button" key={k} className={`lm-chip${k === seen ? ' is-seen' : ''}`} onClick={() => { setSeen(k); setStage(STAGES.length); }}
                  aria-label={`Show how "${word(chosen(k)!)}" was chosen`} aria-pressed={k === seen} disabled={busy === 'slow'}
                >
                  {word(chosen(k)!)}
                </button>
              )))}
              {busy ? <span className="lm-caret" aria-hidden="true" /> : null}
            </p>
          ) : (
            <p className="lm-plain">{model?.tokenizer.decode(run.ids.slice(run.prompt))}{busy ? <span className="lm-caret" aria-hidden="true" /> : null}</p>
          )}
          {run ? (
            <p className="lm-note" role="status">
              {busy ? 'Writing.' : run.done ? `${run.ids.length - run.prompt} tokens, all made up.${chips ? ' Click any token to see how it was chosen.' : ''}` : 'Stopped.'}
            </p>
          ) : null}
        </div>

        <div className="lm-controls">
          <label className="lm-field">
            <span>Bug class</span>
            <select value={kind} onChange={(e) => setKind(e.target.value)} disabled={!model || !!busy}>
              {KINDS.map((k) => <option key={k}>{k}</option>)}
            </select>
          </label>
          <label className="lm-field">
            <span>Heat {heat.toFixed(1)}</span>
            <input type="range" min={0} max={1.6} step={0.1} value={heat} disabled={!model || !!busy} onChange={(e) => setHeat(Number(e.target.value))} />
          </label>
          <p className="lm-note">Heat (temperature, in the papers) decides how bold the model is. At 0 it always takes its favourite token. Above 1 it gets strange.</p>
          <div className="lm-buttons">
            {busy ? (
              <button type="button" className="button is-red" onClick={stop}>Stop</button>
            ) : (
              <>
                <button type="button" className="button is-red" onClick={() => write(false)} disabled={!model}>Write a description</button>
                <button type="button" className="button" onClick={() => write(true)} disabled={!model}>Write slowly and show each step</button>
              </>
            )}
          </div>
        </div>
      </div>

      {run && step && model ? <Inside model={model} run={run} step={step} stage={stage} /> : null}
    </section>
  );
}

/** Everything the model did to make one choice, one stage after the other. */
function Inside({ model, run, step, stage }: { model: LanguageModel; run: Run; step: Step; stage: number }) {
  const { vocab } = model.tokenizer, { heads, width, vocab: size } = model.shape;
  const context = run.ids.slice(0, step.at + 1), shown = context.slice(-WINDOW), hidden = context.length - shown.length;
  const winner = step.token === END ? 'the end of the text' : `"${show(vocab[step.token]!)}"`;
  const open = (name: (typeof STAGES)[number]) => stage > STAGES.indexOf(name);
  const order = ranked(step.chances), top = order.slice(0, 8), best = step.chances[top[0]!]!;

  return (
    <div className="lm-inside" aria-live="off">
      <h2>How the model chose {winner}</h2>
      <ol className="lm-stages">
        <li className={open('tokens') ? 'is-open' : ''}>
          <h3>The text, cut into tokens</h3>
          <p>The model knows {size.toLocaleString('en')} pieces of text, and everything it reads is cut into them. Each piece has a number. The first one is the end mark of the text before: that is how the model knows that a new description starts.</p>
          <p className="lm-chips is-small">
            {hidden ? <span className="lm-chip is-gone">{hidden} before</span> : null}
            {shown.map((id, i) => <span key={i} className={`lm-chip${i === shown.length - 1 ? ' is-now' : ''}${id === END ? ' is-mark' : ''}`}>{id === END ? 'end' : show(vocab[id]!)}<small>{id}</small></span>)}
          </p>
        </li>
        <li className={open('numbers') ? 'is-open' : ''}>
          <h3>The last token becomes {width} numbers</h3>
          <p>Tokens with a similar use get similar numbers. Grey is near zero, blue below, red above.</p>
          <Numbers values={step.trace.embedded} />
        </li>
        <li className={`is-wide${open('layer 1') ? ' is-open' : ''}`}>
          <h3>Four layers: look back, then think</h3>
          <p>In each layer {heads} heads look back at the earlier tokens, each in its own way: the brighter a square, the more that token counted. Then the layer works on what it found. The last row says what the model would answer if it stopped after that layer.</p>
          <Grid model={model} step={step} shown={shown} hidden={hidden} layers={Math.max(0, Math.min(step.trace.layers.length, stage - 2))} />
        </li>
        <li className={open('scores') ? 'is-open' : ''}>
          <h3>Every token gets a chance</h3>
          <p>At the end each of the {size.toLocaleString('en')} tokens gets a score, and the scores become chances that add up to 100%.{step.heat > 0 ? ` Heat ${step.heat.toFixed(1)} is already counted in.` : ''}</p>
          <ol className="lm-bars">
            {top.map((id) => (
              <li key={id} className={id === step.token ? 'is-won' : ''}>
                <span className="lm-chip">{id === END ? 'end' : show(vocab[id]!)}</span>
                <span className="lm-bar"><span style={{ width: `${(step.chances[id]! / best) * 100}%` }} /></span>
                <span>{percent(step.chances[id]!)}</span>
              </li>
            ))}
          </ol>
        </li>
        <li className={open('dice') ? 'is-open' : ''}>
          <h3>A dice roll picks one</h3>
          {step.heat > 0 ? (
            <>
              <p>The chances lie side by side, the likeliest first. The dice landed on {step.roll.toFixed(3)}, and that place belongs to {winner}.</p>
              <Dice chances={step.chances} order={order} roll={step.roll} winner={step.token} />
            </>
          ) : <p>At heat 0 there is no dice: the likeliest token always wins.</p>}
        </li>
      </ol>
    </div>
  );
}

function Numbers({ values }: { values: Float32Array }) {
  const top = Math.max(...values.map(Math.abs)) || 1;
  const level = (v: number) => Math.sign(v) * Math.min(3, Math.floor((Math.abs(v) / top) * 3.6));
  return (
    <svg className="lm-numbers" viewBox={`0 0 32 ${Math.ceil(values.length / 32)}`} role="img" aria-label={`${values.length} numbers, between ${Math.min(...values).toFixed(2)} and ${Math.max(...values).toFixed(2)}`}>
      {[...values].map((v, i) => <rect key={i} x={i % 32 + 0.06} y={Math.floor(i / 32) + 0.06} width={0.88} height={0.88} className={`v${level(v)}`} />)}
    </svg>
  );
}

/** Rows: the earlier tokens. Columns: every head of every layer. The brighter a square, the more that token counted. */
function Grid({ model, step, shown, hidden, layers }: { model: LanguageModel; step: Step; shown: number[]; hidden: number; layers: number }) {
  const { vocab } = model.tokenizer, heads = model.shape.heads;
  const level = (w: number) => (w >= 0.5 ? 5 : w >= 0.25 ? 4 : w >= 0.12 ? 3 : w >= 0.05 ? 2 : w >= 0.015 ? 1 : 0);
  const share = (n: number, h: number, row: number) => {
    const look = step.trace.layers[n]!.looks[h]!;
    return row < 0 ? look.slice(0, hidden).reduce((a, b) => a + b, 0) : look[hidden + row]!;
  };
  const rows = [...(hidden ? [-1] : []), ...shown.map((_, i) => i)];
  return (
    <div className="lm-grid-wrap" tabIndex={0} role="region" aria-label="Where each head looked">
      <table className="lm-grid">
        <thead>
          <tr><td />{step.trace.layers.map((_, n) => <th key={n} scope="colgroup" colSpan={heads} className={n < layers ? 'is-open' : ''}>Layer {n + 1}</th>)}</tr>
        </thead>
        <tbody>
          {rows.map((row) => (
            <tr key={row}>
              <th scope="row">{row < 0 ? `${hidden} before` : <span className={`lm-chip${row === shown.length - 1 ? ' is-now' : ''}`}>{shown[row] === END ? 'end' : show(vocab[shown[row]!]!)}</span>}</th>
              {step.trace.layers.map((_, n) => Array.from({ length: heads }, (_, h) => {
                const w = share(n, h, row);
                return <td key={`${n}-${h}`} className={`a${level(w)}${h === 0 ? ' is-first' : ''}${n < layers ? ' is-open' : ''}`} title={`layer ${n + 1}, head ${h + 1}: ${percent(w)}`}><span className="sr-only">{percent(w)}</span></td>;
              }))}
            </tr>
          ))}
        </tbody>
        <tfoot>
          <tr>
            <th scope="row">Best guess</th>
            {step.trace.layers.map((layer, n) => (
              <td key={n} colSpan={heads} className={n < layers ? 'is-open' : ''}>
                {ranked(layer.guess).slice(0, 2).map((id) => <span key={id} className="lm-guess"><span className="lm-chip">{id === END ? 'end' : show(vocab[id]!)}</span> {percent(layer.guess[id]!)}</span>)}
              </td>
            ))}
          </tr>
        </tfoot>
      </table>
    </div>
  );
}

function Dice({ chances, order, roll, winner }: { chances: Float32Array; order: number[]; roll: number; winner: number }) {
  const parts: { id: number; from: number; size: number }[] = [];
  let at = 0;
  for (const id of order.slice(0, 8)) {
    parts.push({ id, from: at, size: chances[id]! });
    at += chances[id]!;
  }
  return (
    <div className="lm-dice">
      <svg viewBox="0 0 1000 40" preserveAspectRatio="none" aria-hidden="true">
        {parts.map((p, i) => <rect key={p.id} x={p.from * 1000} y={8} width={Math.max(0, p.size * 1000 - 2)} height={24} className={p.id === winner ? 'is-won' : i % 2 ? 'is-even' : 'is-odd'} />)}
        <rect x={at * 1000} y={8} width={(1 - at) * 1000} height={24} className="is-rest" />
        <rect x={roll * 1000 - 2} y={0} width={4} height={40} className="lm-roll" />
      </svg>
      <p className="lm-note">The grey part at the end is the other {(chances.length - parts.length).toLocaleString('en')} tokens together: {percent(1 - at)}.</p>
    </div>
  );
}
