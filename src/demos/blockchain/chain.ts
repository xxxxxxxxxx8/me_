import { sha256 } from '../wallet/sha256.ts';
import { addressOf, multiply, recover, sign, toHex, utf8, type Signature } from '../wallet/wallet.ts';

export type Tx = { from: string; to: string; amount: number; count: number; sig?: Signature };
export type Block = { index: number; prev: string; time: number; difficulty: number; root: string; nonce: number; hash: string; txs: Tx[] };
export type Proof = { hash: string; left: boolean }[];

export const REWARD = 50, MINT = 'new coins', ZERO = '0'.repeat(64);
const digest = (text: string) => sha256(utf8(text));
const hashText = (text: string) => toHex(digest(text));
const txText = (t: Tx) => [t.from, t.to, t.amount, t.count].join('|');
export const txHash = (t: Tx) => hashText(txText(t) + '|' + (t.sig ? [t.sig.r, t.sig.s, t.sig.v].join('|') : ''));

/** `count` is how many payments this sender made before. It stops the same payment from being used twice. */
export function pay(key: bigint, to: string, amount: number, count: number): Tx {
  const tx = { from: addressOf(multiply(key)), to, amount, count };
  return { ...tx, sig: sign(digest(txText(tx)), key) };
}

const pairUp = (row: string[]) => row.flatMap((h, i) => (i % 2 ? [] : [hashText(h + (row[i + 1] ?? h))]));
export function merkleRoot(hashes: string[]): string {
  let row = hashes.length ? hashes : [ZERO];
  while (row.length > 1) row = pairUp(row);
  return row[0]!;
}
export function merkleProof(hashes: string[], at: number): Proof {
  const proof: Proof = [];
  for (let row = hashes; row.length > 1; row = pairUp(row), at >>= 1) proof.push({ hash: row[at ^ 1] ?? row[at]!, left: at % 2 === 1 });
  return proof;
}
export const checkProof = (leaf: string, proof: Proof, root: string) =>
  proof.reduce((h, p) => hashText(p.left ? p.hash + h : h + p.hash), leaf) === root;

const head = (b: Block) => [b.index, b.prev, b.time, b.difficulty, b.root].join('|') + '|';
export function zeroBits(hash: Uint8Array): number {
  let bits = 0;
  for (const byte of hash) { if (byte) return bits + Math.clz32(byte) - 24; bits += 8; }
  return bits;
}

export function newBlock(prev: Block | null, miner: string, txs: Tx[], difficulty: number, time: number): Block {
  const index = prev ? prev.index + 1 : 0, all = [{ from: MINT, to: miner, amount: REWARD, count: index }, ...txs];
  return { index, prev: prev?.hash ?? ZERO, time, difficulty, root: merkleRoot(all.map(txHash)), nonce: 0, hash: '', txs: all };
}
/** Tries up to maxHashes numbers and returns. Call it again, once per frame for example, until `found` is true. */
export function mineStep(block: Block, maxHashes: number): { block: Block; hashes: number; found: boolean } {
  const start = head(block);
  for (let i = 0; i < maxHashes; i++) {
    const hash = digest(start + (block.nonce + i));
    if (zeroBits(hash) >= block.difficulty) return { block: { ...block, nonce: block.nonce + i, hash: toHex(hash) }, hashes: i + 1, found: true };
  }
  return { block: { ...block, nonce: block.nonce + maxHashes }, hashes: maxHashes, found: false };
}
export function mine(block: Block): Block {
  for (;;) { const step = mineStep(block, 10_000); if (step.found) return step.block; block = step.block; }
}

type State = { balance: Map<string, number>; count: Map<string, number> };
/** Returns the broken rule, or null when the block is fine. Changes `state` only when it is fine. */
function apply(state: State, prev: Block | null, b: Block, difficulty: number): string | null {
  if (b.index !== (prev ? prev.index + 1 : 0)) return 'wrong block number';
  if (b.prev !== (prev?.hash ?? ZERO)) return 'does not point to the block before it';
  if (prev && b.time < prev.time) return 'older than the block before it';
  if (b.difficulty !== difficulty) return 'wrong difficulty';
  if (b.root !== merkleRoot(b.txs.map(txHash))) return 'the payments do not match the Merkle root';
  const hash = digest(head(b) + b.nonce);
  if (b.hash !== toHex(hash)) return 'the hash does not match the content';
  if (zeroBits(hash) < difficulty) return 'not enough work';
  const balance = new Map(state.balance), count = new Map(state.count);
  for (const [i, t] of b.txs.entries()) {
    if (!Number.isSafeInteger(t.amount) || t.amount <= 0) return `payment ${i}: the amount is not a positive whole number`;
    if ((t.from === MINT) !== (i === 0)) return `payment ${i}: only the first payment makes new coins`;
    if (i === 0) { if (t.amount !== REWARD || t.count !== b.index) return 'payment 0: wrong reward'; }
    else {
      const { sig, ...rest } = t;
      let signer = '';
      try { signer = sig ? addressOf(recover(digest(txText(rest)), sig)) : ''; } catch { /* not a point on the curve */ }
      if (signer !== t.from) return `payment ${i}: bad signature`;
      if (t.count !== (count.get(t.from) ?? 0)) return `payment ${i}: already used or out of order`;
      if ((balance.get(t.from) ?? 0) < t.amount) return `payment ${i}: spends more than the sender has`;
      balance.set(t.from, balance.get(t.from)! - t.amount);
      count.set(t.from, t.count + 1);
    }
    balance.set(t.to, (balance.get(t.to) ?? 0) + t.amount);
  }
  Object.assign(state, { balance, count });
  return null;
}
export function checkChain(chain: Block[], difficulty: number): { error: string | null; at: number; balance: Map<string, number> } {
  const state: State = { balance: new Map(), count: new Map() };
  for (const [i, b] of chain.entries()) {
    const error = apply(state, chain[i - 1] ?? null, b, difficulty);
    if (error) return { error, at: i, balance: state.balance };
  }
  return { error: null, at: -1, balance: state.balance };
}
/** The valid chain with more blocks wins. In a tie we keep the one we saw first. */
export const choose = (mine: Block[], other: Block[], difficulty: number) =>
  other.length > mine.length && !checkChain(other, difficulty).error ? other : mine;

export function random(seed: number) {
  return () => {
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 2 ** 32;
  };
}
/** Bitcoin paper, section 11: the chance that an attacker with share q catches up from z blocks behind. */
export function paperChance(q: number, z: number): number {
  const p = 1 - q, lambda = z * (q / p);
  if (q >= p) return 1;
  let sum = 1, poisson = Math.exp(-lambda);
  for (let k = 0; k <= z; k++) { if (k) poisson *= lambda / k; sum -= poisson * (1 - (q / p) ** (z - k)); }
  return sum;
}
/** Plays the race block by block. An attacker 60 blocks behind gives up. Call it again with the same `next` for more runs. */
export function simulate(q: number, z: number, runs: number, next: () => number): number {
  let wins = 0;
  for (let i = 0; i < runs; i++) {
    let honest = 0, attacker = 0;
    while (honest < z) if (next() < q) attacker++; else honest++;
    let behind = z - attacker;
    while (behind > 0 && behind < 60) behind += next() < q ? -1 : 1;
    if (behind <= 0) wins++;
  }
  return wins;
}
