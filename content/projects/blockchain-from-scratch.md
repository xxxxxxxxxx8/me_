---json
{
  "slug": "blockchain-from-scratch",
  "name": "Blockchain from scratch",
  "group": "blockchain",
  "summary": "Hashing, payments, mining and forks in plain TypeScript, with an attacker who tries to rewrite history.",
  "stack": ["TypeScript", "SHA-256", "Proof of work"],
  "url": "",
  "status": "published",
  "sort": 21
}
---
![A terminal with two tables. Mining takes 0.038, 0.104 and 1.477 seconds per block at 8, 12 and 16 zero bits. Below, four simulated chances of an attacker stand next to the numbers from the formula.](/shots/projects/blockchain-demo.webp#1052x444 "Four more zero bits mean about 16 times more work.")

A blockchain is a list of blocks, and every block contains the hash of the one before it. A hash is a short fingerprint of some data. Change one old payment and every fingerprint after it is wrong.

I wrote all of it myself, without a library: SHA-256, signed payments, a Merkle tree, mining, and the rule that picks a winner when two chains disagree.

- **Mining** means trying numbers until the hash of the block starts with enough zero bits. It runs in small steps, so a web page stays usable while it works.
- **A Merkle proof** shows that one payment is in a block without sending the whole block.
- **A bad block** is refused with the rule it breaks, such as "payment 2: spends more than the sender has".
- **In a fork** the longer valid chain wins.

## Can an attacker rewrite history?

Someone with a share of all mining power is some blocks behind and tries to overtake the honest chain. The [Bitcoin paper](https://bitcoin.org/bitcoin.pdf) has a formula for this in section 11. I played the race 200,000 times for each row:

| Share | Blocks behind | My simulation | The paper | Exact |
| --- | --- | ---: | ---: | ---: |
| 10% | 2 | 5.615% | 5.098% | 5.600% |
| 10% | 5 | 0.190% | 0.091% | 0.178% |
| 30% | 5 | 19.781% | 17.735% | 19.762% |
| 30% | 10 | 6.470% | 4.166% | 6.511% |

The attacker does better in my simulation every time. The paper takes a shortcut: it assumes that the honest miners need exactly the average time for their blocks. Really they are sometimes slow, and that helps the attacker. Meni Rosenfeld worked out the exact chance in 2014, in [Analysis of hashrate-based double spending](https://arxiv.org/abs/1402.2009). That is the last column, and my simulation agrees with it within the noise of 200,000 runs.

## Run it

```console
$ node --experimental-strip-types labs/blockchain/demo.ts
$ node --experimental-strip-types --test tests/chain.test.ts
```

It is a model for learning. There is no network, and the difficulty stays the same. The signatures come from my [wallet from scratch](/projects/wallet-from-scratch).
