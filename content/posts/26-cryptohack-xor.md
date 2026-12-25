---json
{
  "repo": "training",
  "slug": "cryptohack-xor",
  "title": "Seven known letters gave me the key",
  "summary": "XOR undoes itself. If I know a piece of the message, the calculation that hides it hands me the key instead.",
  "tags": ["crypto", "xor", "python"],
  "facts": [
    { "label": "Platform", "value": "CryptoHack" },
    { "label": "Challenges", "value": "XOR Starter, XOR Properties, Favourite byte, You either know" },
    { "label": "Weakness", "value": "CWE-327, a cipher that breaks when part of the message is known" },
    { "label": "Tools", "value": "Python" }
  ],
  "clearance": "public",
  "status": "published",
  "publishedOn": "2026-12-24"
}
---
## One operation, both directions

XOR compares two bits. If they are equal the result is 0, if they differ it is 1. Doing it twice with the same key brings the first value back, so one small function locks and unlocks:

```python
def xor(data, key):                                  # the key starts again when it is shorter than the data
    return bytes(a ^ b for a, b in zip(data, cycle(key)))
```

That makes it a popular home-made cipher. Four challenges on CryptoHack show what is wrong with it, and the first one only asks you to use it once.

## Keys that cancel each other

XOR Properties locks the flag with three random keys, one after the other. Among the values it gives me are these:

```text
KEY1
KEY2 ^ KEY3
FLAG ^ KEY1 ^ KEY3 ^ KEY2
```

The order doesn't matter in XOR, and a value with itself becomes zero. So I XOR the last line with `KEY1`, then with `KEY2 ^ KEY3`, and only the flag is left. I never learn the second or the third key, and I don't need them.

## A lock with 256 keys

In Favourite byte, every letter is locked with the same single byte. The author keeps that byte secret, but a byte has only 256 values. I try them all and look for a result that starts with `crypto{`. It was number 16.

## The key falls out

The last challenge has a real key that repeats, and it says that I'll never be able to guess it. I don't have to. Look at what XOR does with three things:

| I have | XOR with | I get |
| --- | --- | --- |
| Message | Key | Locked text |
| Locked text | Key | Message |
| Locked text | Message | **Key** |

I don't know the message, but I know how it starts. Every flag there begins with `crypto{`, and that is seven letters.

![A terminal. The script prints the beginning of four answers. In Python, the first seven locked bytes and the word crypto with a bracket give myXORke.](/shots/training/cryptohack-xor.webp#1000x328 "Seven locked bytes and seven known letters give seven letters of the key.")

`myXORke`. One letter is missing, and everybody can guess it. I still wanted to be sure, so I let Python check two things:

- How long is the key? With eight letters all known places turn into clean text, and the last character of the message comes out as `}`, as it should. With 7, 9, 10, 11 or 12 letters I get garbage.
- Which letter is the eighth? Eight characters give a clean answer: `p q x y z { | }`. Only `y` makes a word.

My first script took the eighth letter from the closing `}`. The result was right, and the reason was wrong: that place belongs to the second letter of the key, which happens to be a `y` too.

## Why this matters outside a game

"Nobody knows the message" is almost never true. Every PNG file starts with the same eight bytes. I locked a picture of 57 KB with eight random characters, and those first eight bytes were enough to get the key and the whole picture back.

I met the same weakness in a [cat extension that steals passwords](/ctf/x-tension). It used XOR with a number that could be read from the clock.

## How to do it right

XOR itself is fine. Good ciphers such as ChaCha20 end with exactly this step. The difference is what they add to the message: a stream of numbers that is as long as the message, looks random, and is never used twice. As soon as a key repeats, the table above works again.

So don't build it yourself. Use a finished recipe that also notices changes, such as AES-GCM or ChaCha20-Poly1305, and a new random nonce, a number used only once, for every message.

## What it teaches

A cipher has to hold even when the attacker knows most of the message. This one fell with seven letters.

The challenges are on [CryptoHack](https://cryptohack.org/challenges/general/), and you can read them without an account.
