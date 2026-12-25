---json
{
  "repo": "training",
  "slug": "ethernaut-money-that-moves",
  "title": "20 tokens minus 21 is a fortune",
  "summary": "Four Ethernaut levels where money goes the wrong way: below zero, to a king who can't be paid, into a contract that refuses it, and out again three times.",
  "tags": ["blockchain", "solidity", "reentrancy"],
  "facts": [
    { "label": "Platform", "value": "Ethernaut, by OpenZeppelin" },
    { "label": "Challenges", "value": "Token, King, Force, Re-entrancy" },
    { "label": "Weakness", "value": "CWE-191, a number below zero, and CWE-1265, reentrancy" },
    { "label": "Played on", "value": "A local chain in a container" },
    { "label": "Tools", "value": "Foundry (cast, forge, anvil)" }
  ],
  "clearance": "public",
  "status": "published",
  "publishedOn": "2026-12-25"
}
---
I had 20 tokens and gave away 21. After that my balance was a number with 78 digits.

I played this level and three more about money on a chain that exists only inside a container on my computer.

## Token: 20 minus 21

```solidity title="Token.sol"
require(balances[msg.sender] - _value >= 0);
balances[msg.sender] -= _value;
balances[_to] += _value;
```

These balances are of the type `uint256`, whole numbers without a minus sign. When such a number goes below zero, it starts again at the top. So 20 minus 21 isn't -1 but the highest number there is, and the check `>= 0` can never say no.

![A terminal with two levels. In Token my balance goes from 20 to a number with 78 digits after I send 21. In King, a contract buys the crown for 0.001 ether, and a payment of 1 ether from somebody else fails.](/shots/training/ethernaut-token-king.webp#1286x705 "Above: 20 minus 21. Below: 1 ether isn't enough to replace a king who can't be paid.")

## King: a crown nobody can buy

```solidity title="King.sol"
receive() external payable {
    require(msg.value >= prize || msg.sender == owner);
    payable(king).transfer(msg.value);
    king = msg.sender;
    prize = msg.value;
}
```

Whoever pays at least the last price becomes king, and the old king gets that money. If the payment to the old king fails, the whole transaction fails. So I bought the crown with a contract that has no function to receive ether. From then on nobody can pay the king, and so nobody can replace him.

## Force: a gift that can't be refused

This contract is empty, and a normal payment to it fails. But a contract that ends itself with `selfdestruct` may choose who gets its ether, and the receiver isn't asked:

```solidity title="Attacks.sol"
contract Push {
    constructor(address payable level) payable {
        selfdestruct(level);
    }
}
```

A contract that believes "my balance is only what my own functions took in" is wrong from this moment on.

## Re-entrancy: paid three times

```solidity title="Reentrance.sol, shortened"
if (balances[msg.sender] >= _amount) {
    (bool result,) = msg.sender.call{value: _amount}("");
    …
    balances[msg.sender] -= _amount;
}
```

The level pays first and writes it down afterwards. When the ether arrives at my contract, my code runs, and it asks for the same amount again. My balance hasn't changed yet, so the level pays again.

![The trace of the attack. Three calls of withdraw are nested inside each other, each one started by the payment of the one before. In the end I receive 1500000000000000 wei and the balance of the level is 0.](/shots/training/ethernaut-reentrance.webp#1208x1024 "Every withdraw starts inside the payment of the one before it.")

I put in 0.0005 ether and got 0.0015 back, everything the level had. Then the level subtracts three times from a balance that was enough for one. That is the Token bug again: it now believes it owes my contract a number with 78 digits.

## The same level with a new compiler

Since version 0.8, Solidity stops when a number goes below zero. I built the same level with 0.8.39 and ran the same attack:

```console
$ ./run.sh newcompiler
…
    │   │   │   └─ ← [Revert] panic: arithmetic underflow or overflow (0x11)
…
$ cast balance $level
1500000000000000
```

The second subtraction fails, and that takes all three payments back. The level even keeps my 0.0005 ether. It ignores the failed payment and takes the amount off my balance anyway.

That is luck and not a fix. The broken bank in my [contract bug lab](/projects/contract-bug-lab) sets the balance to zero instead of subtracting, and there the attack works with 0.8.39 too.

## How to fix it

- Write it down first, pay last.
- Let people collect their money instead of sending it to them. Then a king who can't be paid only hurts himself.
- Count what came in with a variable of your own, not with the balance of the contract.
- Compare before you subtract: `require(balances[msg.sender] >= _value)`.

## What it teaches

Sending ether can mean running the code of somebody I don't know. They can refuse, and they can call me back before I'm done.

The levels come from [Ethernaut](https://ethernaut.openzeppelin.com/) by OpenZeppelin. The [files I quote](https://github.com/OpenZeppelin/ethernaut/tree/d05643a40aa98c45d66247c69ffceab8f44dd8cb/contracts/src/levels) name the MIT licence in their first line.
