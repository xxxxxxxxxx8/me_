---json
{
  "repo": "training",
  "slug": "cryptohack-encoding",
  "title": "Four secrets that never had a key",
  "summary": "Numbers, hex, Base64 and one huge integer look like secret code. All four are only different spellings, and anybody can read them back.",
  "tags": ["crypto", "encoding", "python"],
  "facts": [
    { "label": "Platform", "value": "CryptoHack" },
    { "label": "Challenges", "value": "ASCII, Hex, Base64, Bytes and Big Integers" },
    { "label": "Weakness", "value": "CWE-261, encoding a password instead of protecting it" },
    { "label": "Tools", "value": "Python, curl, base64" }
  ],
  "clearance": "public",
  "status": "published",
  "publishedOn": "2026-12-24"
}
---
## It looks like code

`63727970746f7b…` could be the start of a secret message. This is all it took to read it:

```python
bytes.fromhex("63727970746f7b…")
```

I didn't need a key, and I didn't have to guess anything. That is the point of the first four challenges on CryptoHack.

## One word, four spellings

| Spelling | The word `cat` | How to recognise it |
| --- | --- | --- |
| ASCII numbers | `99 97 116` | Every number is between 0 and 127 |
| Hex | `636174` | Only `0` to `9` and `a` to `f`, always in pairs |
| Base64 | `Y2F0` | Big and small letters, digits, `+` and `/`, sometimes `=` at the end |
| One big integer | `6513012` | One long number |

A computer only stores numbers, and ASCII is the old table that says which number means which letter. Hex writes the same numbers with sixteen digits instead of ten, so 99 becomes `63`. Base64 takes three bytes at a time and cuts them into four smaller pieces, one of 64 harmless characters for each. And if you read all the hex digits as one number, you get the last row. RSA needs that one, because it can only calculate with numbers.

## The four answers

```python title="encoding.py, the part that matters"
bytes(numbers)
bytes.fromhex(hex_text)
base64.b64encode(bytes.fromhex(hex_for_base64))
big_number.to_bytes((big_number.bit_length() + 7) // 8, "big")
```

![A terminal. The script prints the beginning of four answers. Below, curl sends a name and a password, and its Authorization header has a Base64 text in it. One command turns it back into alice:spring-2026.](/shots/training/cryptohack-encoding.webp#1000x328 "Above: the four challenges, shortened. Below: the same mistake in a real protocol.")

The third one is the nicest. Its 27 bytes look like noise in hex, `72bca9b68f…`, and printing them shows nothing readable either. Written as Base64, the same bytes spell a sentence. Nothing about them has changed except the alphabet.

My script had a surprise for me too. It didn't start:

```console
$ python3 encoding.py
SyntaxError: encoding problem: ASCII
```

Its first comment contained the words "Encoding: ASCII". Python reads exactly that in the first two lines as a note about how the file itself is written, and further down I had used a `…`, which ASCII doesn't have. Even a program is only bytes and a table.

## Where this goes wrong

Encoding is useful. It carries data through places that accept only certain characters, like a link or a header. It just isn't protection.

The lower half of the picture is a real protocol, HTTP Basic authentication. The client sends the name and the password in Base64 with every request. I made up Alice and let `curl` build the header. One command reads it back. Only the encrypted connection around it, HTTPS, keeps that password safe.

The same goes for a cookie, a link or a token that looks scrambled. Decode it first. If a user number or a role comes out, and you are allowed to test the system, change it and see whether the server notices.

## What to use instead

- Nobody else may read it: encryption, with a key.
- Everybody may read it, but nobody may change it: a signature, also with a key.
- You only want to compare it later, like a password: a slow hash.

## What it teaches

Ask what a stranger would need to read the text. If the answer is "nothing", it was never a secret.

The challenges are on [CryptoHack](https://cryptohack.org/challenges/general/), and you can read them without an account.
