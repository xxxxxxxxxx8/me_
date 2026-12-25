import assert from 'node:assert/strict';
import test from 'node:test';
import { checkChain, checkProof, choose, merkleProof, merkleRoot, mine, newBlock, paperChance, pay, random, simulate, txHash, type Block } from '../src/demos/blockchain/chain.ts';
import { addressOf, multiply } from '../src/demos/wallet/wallet.ts';

const D = 8, [alice, bob] = [addressOf(multiply(1n)), addressOf(multiply(2n))];
const first = mine(newBlock(null, alice, [], D, 0));
const next = (prev: Block, txs = [] as Parameters<typeof newBlock>[2], miner = bob) => mine(newBlock(prev, miner, txs, D, prev.time + 1));

test('payments move money, and nobody spends it twice', () => {
  const tx = pay(1n, bob, 30, 0), second = next(first, [tx]);
  assert.equal(checkChain([first, second], D).balance.get(alice), 20);
  assert.equal(checkChain([first, second], D).balance.get(bob), 80);
  assert.match(checkChain([first, second, next(second, [tx])], D).error!, /already used/);
  assert.match(checkChain([first, next(first, [tx, pay(1n, bob, 30, 1)])], D).error!, /payment 2: spends more/);
});
test('a bad block says which rule it breaks', () => {
  const good = next(first, [pay(1n, bob, 30, 0)]), error = (b: Block) => checkChain([first, b], D).error;
  assert.equal(error(good), null);
  assert.match(error({ ...good, prev: good.hash })!, /point to the block before/);
  assert.match(error({ ...good, time: -1 })!, /older/);
  assert.match(error({ ...good, difficulty: 1 })!, /wrong difficulty/);
  assert.match(error({ ...good, txs: good.txs.slice(0, 1) })!, /Merkle root/);
  assert.match(error({ ...good, nonce: good.nonce + 1 })!, /hash does not match/);
  assert.match(error(next(first, [{ ...pay(1n, bob, 30, 0), amount: 50 }]))!, /bad signature/);
});
test('a Merkle proof works for every payment and for no other', () => {
  for (const n of [1, 2, 3, 5, 8]) {
    const leaves = Array.from({ length: n }, (_, i) => txHash({ from: 'a', to: 'b', amount: 1, count: i })), root = merkleRoot(leaves);
    leaves.forEach((leaf, i) => assert.ok(checkProof(leaf, merkleProof(leaves, i), root)));
    assert.ok(!checkProof('00', merkleProof(leaves, 0), root));
  }
});
test('the longer valid chain wins a fork, and a tie changes nothing', () => {
  const a = [first, next(first, [], alice)], b = [first, next(first)], longer = [...b, next(b[1]!)];
  assert.equal(choose(a, b, D), a);
  assert.equal(choose(a, longer, D), longer);
  assert.equal(choose(a, [...b, { ...longer[2]!, time: 99 }], D), a);
});
test('the formula gives the numbers printed in the Bitcoin paper', () => {
  for (const [q, z, p] of [[0.1, 1, 0.2045873], [0.1, 5, 0.0009137], [0.3, 5, 0.1773523], [0.3, 10, 0.0416605]] as const) assert.equal(paperChance(q, z).toFixed(7), p.toFixed(7));
});
test('the simulation lands near the formula', () => {
  assert.ok(Math.abs(simulate(0.1, 2, 50_000, random(1)) / 50_000 - paperChance(0.1, 2)) < 0.01);
});
