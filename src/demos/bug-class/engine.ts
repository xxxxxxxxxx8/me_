/** Runs the bug class model from labs/bug-classifier in the browser: a CVE description in, a chance for each of 21 bug classes out. */

/** How a text is cut into words. `word` is a regular expression; pairs join two neighbouring words with one space. */
export type Rule = { word: string; lowercase: boolean; pairs: boolean };
export type Example = { id: string; label: string; cwe: string[]; text: string };
export type Manifest = {
  classes: string[];
  tokenizer: Rule;
  features: string[];
  idf: number[];
  shape: { features: number; classes: number };
  tensors: [name: string, rows: number, cols: number][];
  examples: Example[];
};

/** A word of the text and where it stands in it, so that the page can colour the text itself. */
export type Word = { text: string; start: number; end: number };

/** A feature found in the text: its number, how often it came, and its TF-IDF value. */
export type Term = { feature: number; count: number; value: number };

export type Reading = {
  words: Word[];
  /** For every word, its feature, or -1 if the model doesn't know it. */
  single: Int32Array;
  /** For every word and the one after it, the feature of the pair, or -1. */
  pair: Int32Array;
  /** The features found, in the order of their numbers. */
  terms: Term[];
  scores: Float64Array;
  chances: Float64Array;
  /** The classes, the likeliest first. */
  order: number[];
};

export function cut(text: string, rule: Rule): Word[] {
  const out: Word[] = [];
  for (const m of text.matchAll(new RegExp(rule.word, 'g'))) {
    const start = m.index ?? 0;
    out.push({ text: rule.lowercase ? m[0].toLowerCase() : m[0], start, end: start + m[0].length });
  }
  return out;
}

export function softmax(scores: ArrayLike<number>): Float64Array {
  let top = -Infinity, sum = 0;
  for (let i = 0; i < scores.length; i++) top = Math.max(top, scores[i]!);
  const out = Float64Array.from(scores, (s) => Math.exp(s - top));
  for (const v of out) sum += v;
  return out.map((v) => v / sum);
}

/** The file holds the float32 numbers first (the bias, then one scale per class row), then one byte per weight. */
export function readWeights({ tensors }: Manifest, file: ArrayBuffer): Map<string, Float32Array> {
  const floats = tensors.reduce((n, [, rows, cols]) => n + (rows === 1 ? cols : rows), 0);
  const scale = new Float32Array(file, 0, floats), bytes = new Int8Array(file, floats * 4);
  const out = new Map<string, Float32Array>();
  let f = 0, b = 0;
  for (const [name, rows, cols] of tensors) {
    if (rows === 1) { out.set(name, scale.slice(f, f += cols)); continue; }
    const at = new Float32Array(rows * cols);
    for (let r = 0; r < rows; r++) for (let c = 0, s = scale[f++]!; c < cols; c++) at[r * cols + c] = bytes[b++]! * s;
    out.set(name, at);
  }
  if (b !== bytes.length) throw new Error('The weights file does not match the model description.');
  return out;
}

export class BugClassifier {
  readonly classes: string[];
  readonly features: string[];
  readonly examples: Example[];
  readonly bias: Float32Array;
  private readonly rule: Rule;
  private readonly idf: number[];
  private readonly index: Map<string, number>;
  /** One row of weights for each class, one weight in each row for every feature. */
  private readonly weights: Float32Array;

  constructor(manifest: Manifest, file: ArrayBuffer) {
    this.classes = manifest.classes;
    this.features = manifest.features;
    this.examples = manifest.examples;
    this.rule = manifest.tokenizer;
    this.idf = manifest.idf;
    this.index = new Map(manifest.features.map((t, i) => [t, i]));
    const w = readWeights(manifest, file);
    this.bias = w.get('bias')!;
    this.weights = w.get('weights')!;
  }

  weight(feature: number, k: number): number {
    return this.weights[k * this.features.length + feature]!;
  }

  /** Words, then features with their TF-IDF values, then one score per class: its bias plus every value times its weight. */
  read(text: string): Reading {
    const words = cut(text, this.rule), counts = new Map<number, number>();
    const look = (term: string) => {
      const f = this.index.get(term) ?? -1;
      if (f >= 0) counts.set(f, (counts.get(f) ?? 0) + 1);
      return f;
    };
    const single = Int32Array.from(words, (w) => look(w.text));
    const pair = Int32Array.from({ length: this.rule.pairs ? Math.max(0, words.length - 1) : 0 }, (_, i) => look(`${words[i]!.text} ${words[i + 1]!.text}`));
    // A word that comes twice counts a little more than once: 1 + ln(count). Rare features weigh more (IDF). Then the length becomes 1.
    const terms = [...counts].sort((a, b) => a[0] - b[0]).map(([feature, count]) => ({ feature, count, value: (1 + Math.log(count)) * this.idf[feature]! }));
    const length = Math.sqrt(terms.reduce((s, t) => s + t.value * t.value, 0)) || 1;
    for (const t of terms) t.value /= length;
    const scores = Float64Array.from(this.bias);
    for (const { feature, value } of terms) for (let k = 0; k < scores.length; k++) scores[k]! += value * this.weight(feature, k);
    const chances = softmax(scores);
    return { words, single, pair, terms, scores, chances, order: [...chances.keys()].sort((a, b) => chances[b]! - chances[a]!) };
  }

  /**
   * How much each word pushed the text towards class k. A feature adds its value times its weight for k to the score of k; that part is
   * shared among the places where the feature came, and a pair gives half to each of its two words. The pushes add up to the score minus
   * the bias. The weights of each feature average 0 over the classes, so a push above 0 means "more k than the average class".
   */
  pushes(reading: Reading, k: number): Float64Array {
    const part = new Map(reading.terms.map((t) => [t.feature, (t.value * this.weight(t.feature, k)) / t.count]));
    const out = new Float64Array(reading.words.length);
    reading.single.forEach((f, i) => { if (f >= 0) out[i]! += part.get(f)!; });
    reading.pair.forEach((f, i) => {
      if (f < 0) return;
      const half = part.get(f)! / 2;
      out[i]! += half;
      out[i + 1]! += half;
    });
    return out;
  }

  /** The features that pushed class k the most, both ways: [feature, push]. */
  strongest(reading: Reading, k: number, n = 5): { up: [string, number][]; down: [string, number][] } {
    const all = reading.terms.map((t): [string, number] => [this.features[t.feature]!, t.value * this.weight(t.feature, k)]);
    return {
      up: all.filter(([, p]) => p > 0).sort((a, b) => b[1] - a[1]).slice(0, n),
      down: all.filter(([, p]) => p < 0).sort((a, b) => a[1] - b[1]).slice(0, n),
    };
  }
}
