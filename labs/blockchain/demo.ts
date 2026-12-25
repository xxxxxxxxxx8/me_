// node --experimental-strip-types --no-warnings labs/blockchain/demo.ts
import { mineStep, newBlock, paperChance, random, simulate } from '../../src/demos/blockchain/chain.ts';

console.log('zero bits   hashes   seconds   (average of 5 blocks)');
for (const bits of [8, 12, 16]) {
  let hashes = 0; const start = performance.now();
  for (let i = 0; i < 5; i++) {
    let block = newBlock(null, 'miner ' + i, [], bits, i);
    for (;;) { const step = mineStep(block, 2000); hashes += step.hashes; block = step.block; if (step.found) break; }
  }
  console.log(String(bits).padStart(9), String(hashes / 5).padStart(8), ((performance.now() - start) / 5000).toFixed(3).padStart(9));
}
const runs = 200_000, next = random(2026);
console.log(`\nshare  behind   simulated   paper     (${runs} runs each)`);
for (const [q, z] of [[0.1, 2], [0.1, 5], [0.3, 5], [0.3, 10]] as const)
  console.log(String(q).padEnd(6), String(z).padStart(6), (simulate(q, z, runs, next) / runs).toFixed(5).padStart(11), paperChance(q, z).toFixed(5).padStart(9));
