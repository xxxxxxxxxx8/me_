---json
{
  "repo": "training",
  "slug": "cryptohack-gcd-to-rsa",
  "title": "The school trick that finds an RSA private key",
  "summary": "The way we shorten fractions at school, taken a little further, turns a public RSA key into the private one. It only needs two prime numbers.",
  "tags": ["crypto", "rsa", "math", "python"],
  "facts": [
    { "label": "Platform", "value": "CryptoHack" },
    { "label": "Challenges", "value": "Greatest Common Divisor, Extended GCD, Modular Arithmetic 1 and 2, Modular Inverting" },
    { "label": "Weakness", "value": "CWE-331, too little randomness when keys are made" },
    { "label": "Tools", "value": "Python" }
  ],
  "clearance": "public",
  "status": "published",
  "publishedOn": "2026-12-24"
}
---
## Shortening a fraction

At school, 48/18 becomes 8/3, because 6 divides both numbers. The biggest number that does so is the greatest common divisor. Euclid wrote down a fast way to find it more than 2,000 years ago: keep the smaller number and the remainder, and repeat until nothing is left.

```python
def gcd(a, b):
    while b:
        a, b = b, a % b                   # the smaller number, and the remainder
    return a
```

For 48 and 18 the pairs are (48, 18), (18, 12), (12, 6) and (6, 0). The answer is 6.

## Keeping the receipt

The extended version also writes down how to build the answer from the two numbers: 48 times -1 plus 18 times 3 is 6.

If two numbers have no common divisor, the result is 1. Two different primes are like that, so there are always `u` and `v` with `p*u + q*v = 1`. It looks like a game with numbers. Two steps later it opens a lock.

## Counting in circles

Fifteen days from now is the same weekday as tomorrow. Only the remainder after dividing by 7 matters, and this is called calculating modulo 7.

There are no fractions in such a circle, but there is something like dividing. Multiplying by 3 can be undone by multiplying with 5, because 3 times 5 is 15, and 15 is the same as 1. So 5 is the inverse of 3.

How do I find an inverse without trying? With the receipt: 3 times 5 plus 7 times -2 is 1. Modulo 7 the second part disappears, and 3 times 5 is 1. Euclid gives me the inverse for free.

One more rule is needed. If the size of the circle is a prime number `p`, then every number that `p` doesn't divide, raised to the power `p - 1`, gives 1. For the week, 3 to the power 6 is 729, and that is 104 weeks and one day. This is Fermat's little theorem, and it answers the scariest looking of the five challenges without a calculator.

## And that is RSA

An RSA key starts with two secret primes, `p` and `q`. The public key is their product `n` and a number `e`, nearly always 65537.

- To lock a message, raise it to the power `e`, modulo `n`.
- To unlock it, raise the result to the power `d`, modulo `n`.

`d` is the private key. It is the inverse of `e`, but modulo `(p-1)*(q-1)`. That is Fermat's rule for two primes at once, and the reason why both powers together change nothing.

I built a small key from the two primes in the Extended GCD challenge:

```python title="toy_rsa.py"
p, q, e = 26513, 32321, 65537
n, d = p * q, inverse(e, (p - 1) * (q - 1))
locked = pow(2026, e, n)
```

Real RSA also mixes random padding into the message first. This one is only for looking at.

![A terminal. The first script lists the five challenges. The second shows a public and a private key, locks and unlocks the message 2026, finds p from n in 1.2 milliseconds, and finds the common prime of two 617 digit keys in 0.6 milliseconds.](/shots/training/cryptohack-rsa.webp#1026x473 "The five challenges, a toy key, its end, and two big keys with one mistake.")

## Where it breaks

Whoever knows `p` and `q` gets `d` with the method from school. Whoever knows only `n` has to find `p` first. For my toy key I tried every odd number, and it took about one millisecond. A normal key today has 617 digits, and nobody knows how to split such a number with the computers we have. The whole lock hangs on this one step.

The step can be skipped when the keys were made carelessly. I made two keys of 617 digits that share one prime. Then `gcd(key1, key2)` is that prime, and it was there in 0.6 milliseconds. Both keys were open.

That isn't only theory. In 2012 a research team scanned the internet, compared the public keys it found, and [got the private keys of 0.5% of the TLS hosts](https://factorable.net/paper.html) this way. Most of them were small devices. One cause was a gap in Linux at the time: right after the start, there was hardly any randomness to make a key from.

## What it teaches

Nobody breaks RSA by being better at powers. They look for the place where a prime was too small, used twice, or easy to guess.

The challenges are on [CryptoHack](https://cryptohack.org/challenges/general/), and you can read them without an account.
