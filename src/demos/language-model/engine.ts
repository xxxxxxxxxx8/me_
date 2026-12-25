/** Runs the small language model from labs/language-model in the browser: one token in, a score for every possible next token out. */

export type Shape = { vocab: number; width: number; heads: number; layers: number; hidden: number; context: number };
type Matrix = { rows: number; cols: number; at: Float32Array };
export type Manifest = { shape: Shape; merges: [string, string][]; tensors: [name: string, rows: number, cols: number][] };

/** What happened inside while the model read one token. The drawing on the page is made of these numbers. */
export type Trace = {
  embedded: Float32Array;
  layers: { looks: Float32Array[]; after: Float32Array; switches: Float32Array; guess: Float32Array }[];
};

const SPLIT = /\n| ?[A-Za-z]+| ?[0-9]{1,3}| ?[^\sA-Za-z0-9]+| /g;
export const END = 0;

export class Tokenizer {
  readonly vocab: string[];
  private readonly id: Map<string, number>;
  private readonly rank = new Map<string, number>();

  constructor(merges: [string, string][]) {
    this.vocab = ['<end>', '\n', ...Array.from({ length: 95 }, (_, i) => String.fromCharCode(32 + i)), ...merges.map(([a, b]) => a + b)];
    this.id = new Map(this.vocab.map((t, i) => [t, i]));
    merges.forEach(([a, b], i) => this.rank.set(`${a}\u0000${b}`, i));
  }

  /** Joins the pair that was learned first, again and again, until no known pair is left. */
  private word(word: string): string[] {
    let parts = [...word];
    while (parts.length > 1) {
      let best = Infinity;
      for (let i = 0; i + 1 < parts.length; i++) best = Math.min(best, this.rank.get(`${parts[i]}\u0000${parts[i + 1]}`) ?? Infinity);
      if (best === Infinity) break;
      const next: string[] = [];
      for (let i = 0; i < parts.length; i++) {
        const joined = i + 1 < parts.length && this.rank.get(`${parts[i]}\u0000${parts[i + 1]}`) === best;
        next.push(joined ? parts[i]! + parts[++i]! : parts[i]!);
      }
      parts = next;
    }
    return parts;
  }

  /** Characters that are not on a US keyboard are left out: the model has never seen them. */
  encode(text: string): number[] {
    return (text.replace(/[^\n -~]/g, '').match(SPLIT) ?? []).flatMap((w) => this.word(w).map((p) => this.id.get(p)!));
  }

  decode(ids: number[]): string {
    return ids.map((i) => (i === END ? '' : this.vocab[i])).join('');
  }
}

/** The weights are stored as one byte each, with one scale for every row. */
export function readWeights({ tensors }: Manifest, file: ArrayBuffer): Map<string, Matrix> {
  const floats = tensors.reduce((n, [, rows, cols]) => n + (rows === 1 ? cols : rows), 0);
  const scale = new Float32Array(file, 0, floats), bytes = new Int8Array(file, floats * 4);
  const out = new Map<string, Matrix>();
  let f = 0, b = 0;
  for (const [name, rows, cols] of tensors) {
    if (rows === 1) { out.set(name, { rows, cols, at: scale.slice(f, f += cols) }); continue; }
    const at = new Float32Array(rows * cols);
    for (let r = 0; r < rows; r++) for (let c = 0, s = scale[f++]!; c < cols; c++) at[r * cols + c] = bytes[b++]! * s;
    out.set(name, { rows, cols, at });
  }
  return out;
}

/** x times a matrix. */
function times(x: Float32Array, { rows, cols, at }: Matrix): Float32Array {
  const out = new Float32Array(cols);
  for (let r = 0; r < rows; r++) {
    const v = x[r]!;
    if (v !== 0) for (let c = 0, i = r * cols; c < cols; c++, i++) out[c]! += v * at[i]!;
  }
  return out;
}

function norm(x: Float32Array, gain: Float32Array): Float32Array {
  let sum = 0;
  for (const v of x) sum += v * v;
  const r = 1 / Math.sqrt(sum / x.length + 1e-6);
  return x.map((v, i) => v * r * gain[i]!);
}

export function softmax(scores: ArrayLike<number>, heat = 1): Float32Array {
  let top = -Infinity, sum = 0;
  for (let i = 0; i < scores.length; i++) top = Math.max(top, scores[i]!);
  const out = Float32Array.from(scores, (s) => Math.exp((s - top) / heat));
  for (const v of out) sum += v;
  return out.map((v) => v / sum);
}

export class LanguageModel {
  readonly tokenizer: Tokenizer;
  readonly shape: Shape;
  private readonly w: Map<string, Matrix>;

  constructor(manifest: Manifest, file: ArrayBuffer) {
    this.shape = manifest.shape;
    this.tokenizer = new Tokenizer(manifest.merges);
    this.w = readWeights(manifest, file);
  }

  matrix(name: string) { return this.w.get(name)!; }

  /** The score of every token, from the running sum of one position. */
  scores(x: Float32Array): Float32Array {
    const { rows, cols, at } = this.matrix('embed'), y = norm(x, this.matrix('norm').at), out = new Float32Array(rows);
    for (let r = 0; r < rows; r++) { let s = 0; for (let c = 0, i = r * cols; c < cols; c++, i++) s += y[c]! * at[i]!; out[r] = s; }
    return out;
  }

  read() { return new Reader(this); }
}

/** One text being read. It remembers the keys and values of earlier tokens, so each new token costs the same small amount of work. */
export class Reader {
  length = 0;
  private readonly keys: Float32Array[][];
  private readonly values: Float32Array[][];

  private readonly model: LanguageModel;

  constructor(model: LanguageModel) {
    this.model = model;
    this.keys = Array.from({ length: model.shape.layers }, () => []);
    this.values = Array.from({ length: model.shape.layers }, () => []);
  }

  next(token: number, trace?: Trace): Float32Array {
    const { model } = this, { width, heads, layers, context } = model.shape, size = width / heads, half = size / 2, place = this.length++;
    if (place >= context) throw new Error('The text is longer than the model can read.');
    let x = model.matrix('embed').at.slice(token * width, (token + 1) * width);
    if (trace) { trace.embedded = x; trace.layers = []; }

    /** Turns pairs of numbers by an angle that grows with the place in the text. */
    const turn = (v: Float32Array) => {
      for (let h = 0; h < heads; h++) for (let i = 0; i < half; i++) {
        const angle = place * 10_000 ** (-i / half), a = h * size + i, b = a + half, c = Math.cos(angle), s = Math.sin(angle);
        [v[a], v[b]] = [v[a]! * c - v[b]! * s, v[a]! * s + v[b]! * c];
      }
      return v;
    };

    for (let n = 0; n < layers; n++) {
      const y = norm(x, model.matrix(`norm1.${n}`).at), q = turn(times(y, model.matrix(`q.${n}`)));
      const keys = this.keys[n]!, values = this.values[n]!;
      keys.push(turn(times(y, model.matrix(`k.${n}`)))); values.push(times(y, model.matrix(`v.${n}`)));
      const mix = new Float32Array(width), looks: Float32Array[] = [];
      for (let h = 0, from = 0; h < heads; h++, from += size) {
        const score = keys.map((k) => { let s = 0; for (let i = from; i < from + size; i++) s += q[i]! * k[i]!; return s / Math.sqrt(size); });
        const share = softmax(score);
        values.forEach((v, p) => { for (let i = from; i < from + size; i++) mix[i]! += share[p]! * v[i]!; });
        looks.push(share);
      }
      const seen = times(mix, model.matrix(`o.${n}`));
      x = x.map((v, i) => v + seen[i]!);
      const w = norm(x, model.matrix(`norm2.${n}`).at), gate = times(w, model.matrix(`gate.${n}`)), up = times(w, model.matrix(`up.${n}`));
      const switches = gate.map((g, i) => (g / (1 + Math.exp(-g))) * up[i]!), thought = times(switches, model.matrix(`down.${n}`));
      x = x.map((v, i) => v + thought[i]!);
      trace?.layers.push({ looks, after: x, switches, guess: softmax(model.scores(x)) });
    }
    return model.scores(x);
  }
}

/**
 * Picks a token by chance: the chances are laid side by side, the likeliest first, and a dice roll between 0 and 1 lands on one.
 * A low heat makes the likely ones win nearly always, a high heat gives the others a turn. At heat 0 the best one always wins.
 */
export function choose(scores: Float32Array, heat: number, roll = Math.random()): { token: number; chances: Float32Array } {
  if (heat <= 0) {
    const token = scores.indexOf(Math.max(...scores)), chances = new Float32Array(scores.length);
    chances[token] = 1;
    return { token, chances };
  }
  const chances = softmax(scores, heat), order = ranked(chances);
  let left = roll;
  for (const token of order) if ((left -= chances[token]!) < 0) return { token, chances };
  return { token: order[order.length - 1]!, chances };
}

/** Token numbers, the likeliest first. */
export const ranked = (chances: Float32Array) => [...chances.keys()].sort((a, b) => chances[b]! - chances[a]!);
