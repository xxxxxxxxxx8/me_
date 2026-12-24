---json
{
  "repo": "ctf",
  "slug": "the-clock",
  "title": "A secret key on a clock face",
  "summary": "Two people share a secret by adding angles on a circle. The prime was missing from the file, but every point on the circle gives it away.",
  "tags": ["crypto", "diffie-hellman", "math"],
  "facts": [
    { "label": "Event", "value": "LA CTF 2026" },
    { "label": "Author", "value": "freed" },
    { "label": "Solved", "value": "After the event, from the public archive" },
    { "label": "Weakness", "value": "A group whose order has only small factors" },
    { "label": "Tools", "value": "Python, pycryptodome" }
  ],
  "clearance": "ended",
  "status": "published",
  "publishedOn": "2026-12-24"
}
---
## The challenge

Alice and Bob agree on a secret with Diffie-Hellman, and the flag is encrypted with it. I get the program and what it printed: both public keys and the encrypted flag. One line of the program is broken on purpose. It says `p = `, and nothing after it.

## Adding angles

```python title="chall.py"
def clockadd(P1,P2):
  x1,y1 = P1
  x2,y2 = P2
  x3 = x1*y2+y1*x2
  y3 = y1*y2-x1*x2
  return x3,y3
```

This is the school rule for the sine and cosine of two angles added together. Each point is the tip of a clock hand, and adding two points adds their angles. Everything happens modulo a prime `p`, the number that is missing.

A public key is the starting point added to itself a secret number of times.

## Getting the prime back

Every point on the clock follows one rule: x² + y² = 1, modulo `p`. So in ordinary numbers, x² + y² − 1 is a multiple of `p`.

The output holds three points, the start and both public keys. That is three multiples of the same prime, and their greatest common divisor is `p`, once the small extra factors are gone.

## The number of points

This `p` leaves a remainder of 3 when divided by 4. In that case the clock has exactly `p + 1` points, and `p + 1` falls apart completely:

![A terminal running the script. It prints the prime, then p + 1 as a product of 4 and sixteen primes of five digits, then the secret key and the flag.](/shots/the-clock.webp#1182x232 "The largest factor is 64489. That is the whole security of a 253-bit key.")

A secret can be found for each factor on its own, and the answers put back together. This is the Pohlig-Hellman method. One search through a 253-bit number becomes seventeen searches of a few hundred steps.

## Solve script

The part that does the work, without the numbers:

```python title="solve.py"
# On the clock x^2 + y^2 = 1, so p divides x^2 + y^2 - 1 for every point we were given.
p = gcd(*(x * x + y * y - 1 for x, y in (G, A, B)))
for small in range(2, 1000):                 # a small extra factor can hide in the gcd
    while p % small == 0: p //= small

secret, mod = 0, 1                           # Pohlig-Hellman: one prime at a time, then CRT
for q, e in factors.items():
    base, x = mul(G, (p + 1) // q), 0
    for i in range(e):
        rest = add(A, mul(G, p + 1 - x))
        x += small_log(base, mul(rest, (p + 1) // q ** (i + 1)), q) * q ** i
    secret += mod * ((x - secret) * pow(mod, -1, q ** e) % q ** e)
    mod *= q ** e
assert mul(G, secret) == A

x, y = mul(B, secret)
print("flag  =", unpad(AES.new(md5(f"{x},{y}".encode()).digest(), AES.MODE_ECB).decrypt(C), 16).decode())
```

It runs in a third of a second.

## What it teaches

- **Leaving out a number doesn't hide it** when everything you print follows from it.
- **The size of the prime isn't the strength.** The largest factor of the group's order is. Real curves are chosen so that this factor is almost as long as the key.

The files are in the [LA CTF archive](https://github.com/uclaacm/lactf-archive), under 2026.
