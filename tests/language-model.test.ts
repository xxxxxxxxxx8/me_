import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { choose, LanguageModel, softmax, type Manifest } from '../src/demos/language-model/engine.ts';

const manifest = JSON.parse(readFileSync('public/models/cve-lm.json', 'utf8')) as Manifest;
const file = readFileSync('public/models/cve-lm.bin');
const model = new LanguageModel(manifest, file.buffer.slice(file.byteOffset, file.byteOffset + file.byteLength));
// Written by labs/language-model/export.py, with the same weights in NumPy.
const check = JSON.parse(readFileSync('labs/language-model/check.json', 'utf8')).check as { text: string; ids: number[]; top: number[]; scores: number[] };

test('the browser cuts text into the same tokens as Python', () => {
  assert.deepEqual(model.tokenizer.encode(check.text), check.ids);
  assert.equal(model.tokenizer.decode(check.ids), check.text);
});

test('the browser gives the same scores as Python, one token at a time', () => {
  const reader = model.read();
  let scores: Float32Array = new Float32Array();
  for (const id of check.ids) scores = reader.next(id);
  const top = [...scores.keys()].sort((a, b) => scores[b]! - scores[a]!).slice(0, check.top.length);
  assert.deepEqual(top, check.top);
  check.top.forEach((id, i) => assert.ok(Math.abs(scores[id]! - check.scores[i]!) < 2e-3, `token ${id}: ${scores[id]} and ${check.scores[i]}`));
});

test('the trace holds what the page draws', () => {
  const reader = model.read(), trace = { embedded: new Float32Array(), layers: [] };
  for (const id of check.ids) reader.next(id, trace);
  const { layers, heads, width, vocab } = manifest.shape;
  assert.equal(trace.embedded.length, width);
  assert.equal(trace.layers.length, layers);
  for (const layer of trace.layers as { looks: Float32Array[]; guess: Float32Array }[]) {
    assert.equal(layer.looks.length, heads);
    for (const look of layer.looks) assert.ok(look.length === check.ids.length && Math.abs(look.reduce((a, b) => a + b) - 1) < 1e-4, 'every head shares out exactly 100%');
    assert.ok(layer.guess.length === vocab && Math.abs(layer.guess.reduce((a, b) => a + b) - 1) < 1e-3);
  }
});

test('heat: zero always takes the best token, and the dice follow the chances', () => {
  const scores = Float32Array.of(1, 3, 2), share = softmax(scores);
  assert.equal(choose(scores, 0, 0.99).token, 1);
  // The likeliest come first: token 1, then 2, then 0.
  assert.equal(choose(scores, 1, share[1]! / 2).token, 1);
  assert.equal(choose(scores, 1, share[1]! + share[2]! / 2).token, 2);
  assert.equal(choose(scores, 1, 0.999999).token, 0);
  assert.ok(Math.abs(choose(scores, 0.5).chances.reduce((a, b) => a + b) - 1) < 1e-6);
});

test('a text longer than the model can read is refused, not cut short silently', () => {
  const reader = model.read();
  for (let i = 0; i < manifest.shape.context; i++) reader.next(1);
  assert.throws(() => reader.next(1), /longer/);
});
