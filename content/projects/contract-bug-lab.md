---json
{
  "slug": "contract-bug-lab",
  "name": "Contract bug lab",
  "group": "blockchain",
  "summary": "Eleven smart contracts with bugs that have cost people money. Each one is robbed in a test, and the same attack fails against its fixed version.",
  "stack": ["Solidity", "Foundry", "Podman"],
  "url": "",
  "status": "published",
  "sort": 20
}
---
![A terminal with the test run. Eleven pairs of lines, one for the broken and one for the fixed contract, such as test_broken_bank_loses_all_10_ether and test_fixed_bank_loses_nothing. The last line says 22 tests passed, 0 failed.](/shots/projects/contract-lab-run.webp#1234x792 "Two tests for every bug: the attack has to work on the broken contract and fail on the fixed one.")

A smart contract is a program that lives on a blockchain and holds money. Anyone can read it, anyone can call it, and nobody can quietly repair it later. So a small mistake has a price.

This lab has eleven of these mistakes. For each one I wrote the broken contract, the fixed contract, and a test that plays the thief against both.

## The bugs

| Bug | What the thief gets from the broken contract | From the fixed one |
| --- | --- | --- |
| Reentrancy: paid first, written down later | All 10 ether | 0 |
| Read-only reentrancy: a price asked at the wrong moment | 45 ether too much for 10 shares | 0 |
| A setup function anyone can call again | The wallet, with 10 ether | 0 |
| `tx.origin` used as a login | 10 ether, after one click by the owner | 0 |
| A price that one trade can move | 48.99 ether | 0 |
| A signature that works twice | 10 payments for 1 voucher | 1 payment |
| Random numbers made from block values | 10 wins in 10 rolls, 40 ether | 167 wins in 1000 rolls, and a loss of 165 ether |
| A first share that costs too much | All 1000 tokens of the next person | A loss of 499.87 tokens |
| Rounding in favour of whoever asks | Almost 10 ether for 0 chips | 0 |
| A failed payment that nobody noticed | 1000 tokens | 0 |
| Two variables in one storage slot | All 10 ether | 0 |

Every number comes from the test run.

## One of them, line by line

A contract keeps its data in numbered boxes called *storage slots*. The first variable goes into slot 0, the next one into slot 1, and so on.

A *proxy* is a contract that keeps the money and the data, but borrows its code from another contract. That way the code can be updated. The borrowing is done with `delegatecall`, which means "run their code on my storage".

```solidity title="src/11-StorageClash.sol"
contract Jar {
    address public lastGiver; // the first variable of a contract is in storage slot 0

    function give(address name) external payable {
        lastGiver = name;
    }
}

contract BrokenProxy is Proxy {
    address private target; // slot 0 again
```

`Jar` is the borrowed code: a jar for tips that remembers a name. `BrokenProxy` keeps the money, and it has to remember one thing itself: the address of the code. Both use their first variable, so both use slot 0. The compiler can't warn anybody, because it never sees the two contracts together.

![The trace of the attack. The first call, give, changes storage slot 0 from the address 0x5615de to 0x2e234d. In the second call the proxy runs the function take of a contract called Drain, and the thief receives 10 ether and 1 wei.](/shots/projects/contract-lab-storage.webp#1000x473 "The @ 0 line is the whole bug. After it, the proxy runs code that belongs to the thief.")

The attack is two calls:

1. I give 1 wei, the smallest amount there is, and say that my name is `0x2e234d…`. That is the address of a contract I wrote. The jar's code writes my "name" into slot 0, and in the proxy slot 0 is the address of the code.
2. I call `take`. The proxy looks up its code, finds mine, and runs it. My code sends me everything.

The fix is to put the address where no variable will ever land, in a slot whose number is made by a hash:

```solidity title="src/11-StorageClash.sol, the fixed proxy"
bytes32 private constant SLOT = bytes32(uint256(keccak256("eip1967.proxy.implementation")) - 1);
```

The same two calls against this version: my name goes into slot 0, where it bothers nobody. The second call fails, because the jar has no function called `take`.

## These really happened

- Reentrancy: The DAO in 2016, [more than 3.6 million ether](https://ethereum.org/en/history/).
- A setup function anyone can call: Parity's shared wallets on 19 July 2017, [153,037 ether](https://www.openzeppelin.com/news/on-the-parity-wallet-multisig-hack-405a8c12e8f7).
- Two variables in one slot: Audius on 23 July 2022, [18,564,497 AUDIO tokens](https://blog.audius.co/posts/audius-governance-takeover-post-mortem-7-23-22).
- A first share that costs too much: Sonne Finance on 14 May 2024, [about 20 million dollars](https://www.certik.com/blog/sonne-finance-incident-analysis).
- Rounding: Balancer and copies of it on 3 November 2025, [more than 120 million dollars](https://www.openzeppelin.com/news/understanding-the-balancer-v2-exploit).

## Run it

```console
$ labs/contracts/run.sh
$ labs/contracts/run.sh trace broken_proxy
$ labs/contracts/run.sh lint src
```

It needs podman or docker. The first run downloads the compiler and the test library. After that the container has no network. The second command prints the picture above, and the third asks Foundry's own linter, a tool that reads code and warns about known mistakes.

The linter points at the cause in four of the eleven: both kinds of reentrancy, the random numbers and the failed payment. For the other seven it prints general advice or nothing.

## What they have in common

Nothing crashes in any of these attacks. Every contract does exactly what it says. What is wrong is something the author believed and never wrote down:

- Nobody will call me again before I'm done.
- Whoever started this is also the one who is asking.
- A price is a fact.
- What is left after rounding is too small to matter.

A tool can't know what somebody believed, which is why it is quiet about seven of them. So I now read a contract with one question: what has to be true here, and which line checks it? If no line does, I write the test first and play the thief.
