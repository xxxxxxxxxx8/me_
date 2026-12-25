import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { BugClassifier, cut, softmax, type Manifest } from '../src/demos/bug-class/engine.ts';

const manifest = JSON.parse(readFileSync('public/models/bug-class.json', 'utf8')) as Manifest;
const file = readFileSync('public/models/bug-class.bin');
const model = new BugClassifier(manifest, file.buffer.slice(file.byteOffset, file.byteOffset + file.byteLength));
// Written by labs/bug-classifier/export.py, with the same one-byte weights in NumPy.
type Check = { id: string; text: string; words: string[]; terms: [feature: number, count: number, value: number][]; scores: number[]; top: string };
const check = JSON.parse(readFileSync('labs/bug-classifier/check.json', 'utf8')) as { texts: Check[] };

test('the browser cuts every text into the same words and features as Python', () => {
  assert.ok(check.texts.length >= 5);
  for (const c of check.texts) {
    const r = model.read(c.text);
    assert.deepEqual(r.words.map((w) => w.text), c.words, c.id);
    assert.deepEqual(r.terms.map((t) => [t.feature, t.count]), c.terms.map(([f, n]) => [f, n]), c.id);
    r.terms.forEach((t, i) => assert.ok(Math.abs(t.value - c.terms[i]![2]) < 1e-9, `${c.id}, ${model.features[t.feature]}: ${t.value} and ${c.terms[i]![2]}`));
  }
});

test('the browser gives the same scores as Python, and the same answer', () => {
  for (const c of check.texts) {
    const r = model.read(c.text);
    assert.equal(r.scores.length, manifest.classes.length);
    c.scores.forEach((s, k) => assert.ok(Math.abs(r.scores[k]! - s) < 1e-6, `${c.id}, ${manifest.classes[k]}: ${r.scores[k]} and ${s}`));
    assert.equal(manifest.classes[r.order[0]!], c.top, c.id);
  }
});

test('a word is a letter and then letters or digits, and keeps its place in the text', () => {
  const text = 'Use-after-free in ksmbd_conn: CVE-2026-1234 lets a remote user crash v2.0';
  const words = cut(text, manifest.tokenizer);
  assert.deepEqual(words.map((w) => w.text), ['use', 'after', 'free', 'in', 'ksmbd', 'conn', 'cve', 'lets', 'a', 'remote', 'user', 'crash', 'v2']);
  for (const w of words) assert.equal(text.slice(w.start, w.end).toLowerCase(), w.text);
});

test('the pushes of the words add up to the score minus the bias, for every class', () => {
  for (const c of check.texts) {
    const r = model.read(c.text);
    for (let k = 0; k < manifest.classes.length; k++) {
      const sum = model.pushes(r, k).reduce((a, b) => a + b, 0);
      assert.ok(Math.abs(sum - (r.scores[k]! - model.bias[k]!)) < 1e-9, `${c.id}, ${manifest.classes[k]}`);
    }
  }
});

test('chances add up to 1, and a text without a known word gets the bias alone', () => {
  const r = model.read('1.2.3 -> 4.5.6 !!!');
  assert.equal(r.words.length, 0);
  assert.deepEqual([...r.scores], [...model.bias]);
  assert.ok(Math.abs(softmax(r.scores).reduce((a, b) => a + b, 0) - 1) < 1e-12);
  assert.ok(Math.abs(model.read(check.texts[0]!.text).chances.reduce((a, b) => a + b, 0) - 1) < 1e-12);
});
