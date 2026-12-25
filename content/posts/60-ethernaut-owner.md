---json
{
  "repo": "training",
  "slug": "ethernaut-who-is-the-owner",
  "title": "Four contracts that let me become their owner",
  "summary": "Two tiny payments, a typo, a middleman and a forwarded call. In the first levels of Ethernaut each of them made me the owner, one only after a success that changed nothing.",
  "tags": ["blockchain", "solidity", "access-control"],
  "facts": [
    { "label": "Platform", "value": "Ethernaut, by OpenZeppelin" },
    { "label": "Challenges", "value": "Hello Ethernaut, Fallback, Fallout, Telephone, Delegation" },
    { "label": "Weakness", "value": "CWE-284, improper access control" },
    { "label": "Played on", "value": "A local chain in a container" },
    { "label": "Tools", "value": "Foundry (cast, forge, anvil)" }
  ],
  "clearance": "public",
  "status": "published",
  "publishedOn": "2026-12-25"
}
---
Most smart contracts have an owner, one address that may do more than everybody else. A contract is a program on a blockchain, so anyone can read the line that decides who the owner is. In four levels of Ethernaut that line has a hole in it.

I played on a chain that exists only inside a container on my computer. `cast` is a command line tool that talks to it.

## Warming up: Hello Ethernaut

The first level explains itself. One function names the next one, and the last one asks for a password. The variable with the password is marked `public`, and for such a variable Solidity adds a function that anyone can call:

```console
$ password=$(cast call $level "password()(string)" | tr -d \"); echo "${password:0:3}…"
eth…
```

## Fallback: pay twice, own everything

```solidity title="Fallback.sol"
receive() external payable {
    require(msg.value > 0 && contributions[msg.sender] > 0);
    owner = msg.sender;
}
```

`receive` runs when somebody sends ether without asking for a function. The normal way to become the owner is to give more than the first owner, who starts with 1000 ether. This way needs one contribution of any size and one plain payment. I sent 1 wei each time, the smallest amount there is, and then took all the money out.

![A terminal with two levels. In Fallback the owner changes after two payments of 1 wei, and the balance ends at 0. In Fallout one call of Fal1out makes me the owner. Both end with: the game says solved, true.](/shots/training/ethernaut-owner.webp#1078x734 "0x7099… is me. The last line of each level is the game's own check.")

## Fallout: one wrong letter

```solidity title="Fallout.sol"
/* constructor */
function Fal1out() public payable {
    owner = msg.sender;
```

A constructor runs once, when a contract is created. In old versions of Solidity it was simply a function with the same name as the contract. This contract is called `Fallout`, and the function is called `Fal1out`, with the digit 1. So it is a normal function, and anyone can call it at any time.

Since version 0.5 a constructor needs the word `constructor`, and this typo can't happen that way any more.

## Telephone: who is calling?

```solidity title="Telephone.sol"
if (tx.origin != msg.sender) {
    owner = _owner;
}
```

`tx.origin` is whoever signed the transaction. `msg.sender` is whoever is calling right now, and that can be another contract. When I call directly, both are me and nothing happens. So I put a contract in the middle:

```solidity title="Attacks.sol"
contract Middleman {
    constructor(ITelephone level) {
        level.changeOwner(msg.sender);
    }
}
```

The call is in the constructor, so creating this contract is already the whole attack.

## Delegation: a success that changed nothing

```solidity title="Delegation.sol"
fallback() external {
    (bool result,) = address(delegate).delegatecall(msg.data);
    if (result) {
        this;
    }
}
```

`fallback` runs when a contract doesn't know the function I ask for. This one passes my request on with `delegatecall`, which means "run their code on my data". The other contract has a function called `pwn` that makes the caller the owner. In both contracts the owner is the first variable, so `pwn` writes to exactly the right place.

I called it. The transaction succeeded, and the owner was still the old one.

![A terminal. The first call of pwn has the status true, but the owner stays the same. The trace shows OutOfGas inside the delegatecall. With a gas limit of 100000 the owner changes to my address.](/shots/training/ethernaut-delegation.webp#1078x647 "The inner call ran out of gas, and the level kept quiet about it.")

Every step on a chain costs gas, and the tool has to guess how much to send. It looks for the smallest amount with which the transaction doesn't fail. This transaction never fails, because the level throws `result` away. So the tool chose 31,456, the inner call ran out, and nobody complained. With 500 more it works.

## How to fix it

- Set the owner in the constructor. After that, only a function that checks `msg.sender == owner` may change it.
- Never change who is in charge inside `receive` or `fallback`.
- Whoever gets a request through `delegatecall` can change everything. Pass on only what you know, and look at the answer.

## What it teaches

I now search a contract for every line that writes to `owner` and ask who can reach it. In Delegation that line is in the other contract, which makes it the hardest one to see.

"Success" was the second lesson. It only means that the outermost call ended well, so I check what really changed.

The levels come from [Ethernaut](https://ethernaut.openzeppelin.com/) by OpenZeppelin. The [files I quote](https://github.com/OpenZeppelin/ethernaut/tree/d05643a40aa98c45d66247c69ffceab8f44dd8cb/contracts/src/levels) name the MIT licence in their first line.
