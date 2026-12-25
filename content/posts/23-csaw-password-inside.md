---json
{
  "repo": "training",
  "slug": "csaw-password-inside",
  "title": "The password was still readable after compiling",
  "summary": "Two programs that carry their own password. One is a script and the other is compiled, and it took me one command each to read it.",
  "tags": ["reversing", "secrets", "c"],
  "facts": [
    { "label": "Platform", "value": "CSAW CTF 2023, qualification round" },
    { "label": "Challenges", "value": "Baby's First, Baby's Third" },
    { "label": "Author", "value": "ElykDeer" },
    { "label": "Solved", "value": "After the event, from the public archive" },
    { "label": "Weakness", "value": "CWE-259, a password written into the program" },
    { "label": "Tools", "value": "strings, gdb, Python" }
  ],
  "clearance": "public",
  "status": "published",
  "publishedOn": "2026-12-24"
}
---
## A script that knows the answer

```python title="babysfirst.py, password shortened"
if input("What's the password? ") == "csawctf{w3_…}":
  print("Correct! Congrats! It gets much harder from here.")
else:
  print("Trying reading the code...")
```

Baby's First is exactly what it looks like. To check my answer, the script has to know the right one, so I read the script instead of guessing.

Baby's Third is the same idea in C. This time the players got a compiled program and no source. Is the password hidden now?

## Compiling is not hiding

A compiler translates the instructions into machine code. The texts it copies as they are, because the program needs them later, letter by letter. `strings` prints every piece of readable text in a file:

![A terminal. The script shows its password. strings on the compiled program prints "Enter your password", then %99s, then the password. In gdb, the two arguments of the comparison are my "hello" and the password.](/shots/training/csaw-strings.webp#1000x502 "Source, compiled file, running program. hide is my own filter that cuts the flag short.")

`%99s` is the instruction to read up to 99 letters. Right behind it stands what they are compared with.

## Would scrambling help?

The programmer could store the password scrambled and put it back together at the start. Then `strings` would find nothing useful.

A debugger still would. The program calls `strcmp`, the function that compares two texts, and at that moment both texts have to be in memory. In the second half of the picture I typed `hello`, stopped the program one step before the comparison, and looked at both sides. No knowledge of the scrambling is needed for that.

Whoever has the program has everything inside it. Tricks only change how long it takes.

## How to fix it

Let a server do the check, and let the program only send what was typed. Then there is nothing to find in the file.

If a program must check on its own, it can keep a hash. That is a fingerprint which is easy to compute from the password and practically impossible to turn back:

```python title="check.py, my version"
typed = hashlib.scrypt(input("What's the password? ").encode(), salt=SALT, n=2**14, r=8, p=1, dklen=32)
print("Correct!" if hmac.compare_digest(typed, SAVED) else "Wrong.")
```

I tried it with a password of my own. The password is accepted. The hash from the file, typed in as the password, is not. `scrypt` is slow on purpose, so that trying out a long list of words costs time. A short password can still be guessed.

One limit stays: somebody with the file can also change the `if`. So whatever the password protects must not be in the file either.

## What it teaches

`strings` takes one second, so it is worth running on every unknown program. The same mistake has other names elsewhere: an API key in a mobile app, or a secret in a script that a website sends to every visitor. If it is delivered, it is public.

The event is over and its servers are gone. The files are in the [CSAW CTF 2023 archive](https://github.com/osirislab/CSAW-CTF-2023-Quals), under `rev`.
