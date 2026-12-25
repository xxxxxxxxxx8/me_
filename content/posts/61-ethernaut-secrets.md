---json
{
  "repo": "training",
  "slug": "ethernaut-nothing-is-secret",
  "title": "Reading a password that was marked private",
  "summary": "One command reads a private variable, and a coin flip on a blockchain can be known before the bet. Three Ethernaut levels that keep their secrets in public.",
  "tags": ["blockchain", "solidity", "randomness"],
  "facts": [
    { "label": "Platform", "value": "Ethernaut, by OpenZeppelin" },
    { "label": "Challenges", "value": "Vault, Privacy, Coin Flip" },
    { "label": "Weakness", "value": "CWE-312, a secret in plain text, and CWE-330, predictable random values" },
    { "label": "Played on", "value": "A local chain in a container" },
    { "label": "Tools", "value": "Foundry (cast, forge, anvil)" }
  ],
  "clearance": "public",
  "status": "published",
  "publishedOn": "2026-12-25"
}
---
`bytes32 private password;` sounds safe. On a blockchain, `private` only means that other contracts can't ask for the variable. Every computer that runs the network has a copy of the data, and anyone may look at it.

I played these three levels on a chain that exists only inside a container on my computer.

## Vault: one command

```solidity title="Vault.sol"
contract Vault {
    bool public locked;
    bytes32 private password;
```

A contract keeps its data in numbered boxes of 32 bytes, called *storage slots*. `locked` is the first variable, so it is in slot 0. The password fills a whole slot, so it gets the next one, slot 1.

![A terminal. In Coin Flip, ten calls give ten wins in a row. In Vault, the command cast storage reads slot 1, shown as 0x412076 and three dots, and this value unlocks the level.](/shots/training/ethernaut-coin-vault.webp#1286x502 "Ten right guesses in a row, and a private password read with one command.")

`cast storage` asks for the raw content of a slot. It needs no trick and no permission. I only cut the output, so the password isn't in the picture.

## Privacy: finding the right box

```solidity title="Privacy.sol, shortened"
bool public locked = true;
uint256 public ID = block.timestamp;
uint8 private flattening = 10;
uint8 private denomination = 255;
uint16 private awkwardness = uint16(block.timestamp);
bytes32[3] private data;

function unlock(bytes16 _key) public {
    require(_key == bytes16(data[2]));
```

The key is in `data[2]`, but which slot is that? The compiler can tell me:

![A terminal. A table lists the variables of the level with their slots: locked in slot 0, ID in slot 1, three small variables in slot 2, data from slot 3. The content of slot 2 ends in b473ff0a. The first half of slot 5 unlocks the level.](/shots/training/ethernaut-privacy.webp#1078x589 "Three small variables share slot 2, and data starts at slot 3.")

Small variables share a slot when they fit. Slot 2 ends in `b473ff0a`, and it has to be read from the right: `0a` is the 10, `ff` is the 255, and `b473` is a piece of the time.

`data` starts at slot 3 and has three parts, so `data[2]` is in slot 5. The level wants only 16 bytes. `bytes16(...)` keeps the left half of the 32, so I sent the left half back.

## Coin Flip: a coin that lies on the table

```solidity title="CoinFlip.sol, shortened"
uint256 blockValue = uint256(blockhash(block.number - 1));
…
uint256 coinFlip = blockValue / FACTOR;
bool side = coinFlip == 1 ? true : false;
```

`FACTOR` is 2 to the power of 255. Dividing by it leaves one bit, the first bit of the last block's hash. That bit is the coin, and everyone can see the last block.

The level wants ten right guesses in a row, a chance of 1 in 1024 for an honest player. I let a contract look first:

```solidity title="Attacks.sol"
function guess(ICoinFlip level) external {
    level.flip(uint256(blockhash(block.number - 1)) >> 255 == 1);
}
```

It has to be a contract, because then my look and the flip are in the same transaction, and so in the same block. A guess I send from outside might land one block later, when the coin has changed.

## How to fix it

- Don't put a secret on a chain. Storing only a hash of the password doesn't save this vault either: whoever unlocks it sends the password in a transaction, and everybody can read that too.
- Check a signature instead. It proves that somebody has the key without showing the key.
- For a random number, take the bet first and use a value that doesn't exist yet. The dice in my [contract bug lab](/projects/contract-bug-lab) work like that, and there the same trick loses money.

## What it teaches

`private` is a message to other programmers, not a lock. When I see it now, I look there first, because the author thought that something in there was worth hiding.

The levels come from [Ethernaut](https://ethernaut.openzeppelin.com/) by OpenZeppelin. The [files I quote](https://github.com/OpenZeppelin/ethernaut/tree/d05643a40aa98c45d66247c69ffceab8f44dd8cb/contracts/src/levels) name the MIT licence in their first line.
