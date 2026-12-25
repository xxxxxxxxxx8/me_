# What the five steps in mathematics.py are good for: a small RSA key, how it is broken, and two big keys that share a prime.
import secrets
from time import perf_counter

from mathematics import gcd, inverse

p, q, e = 26513, 32321, 65537                     # the two primes from "Extended GCD"
n, d = p * q, inverse(e, (p - 1) * (q - 1))
locked = pow(2026, e, n)
print(f"public key    n = {n}, e = {e}")
print(f"private key   d = {d}")
print(f"message 2026  locked: {locked}  unlocked: {pow(locked, d, n)}")

start = perf_counter()
found = next(i for i in range(3, n, 2) if n % i == 0)           # nothing but trying odd numbers
same = inverse(e, (found - 1) * (n // found - 1)) == d
print(f"only from n   p = {found}, the same d: {same}, in {(perf_counter() - start) * 1000:.1f} ms")


def prime(bits):                                  # a random prime, tested the way Miller and Rabin did
    while True:
        c = secrets.randbits(bits) | 1 << bits - 1 | 1 << bits - 2 | 1
        s = ((c - 1) & -(c - 1)).bit_length() - 1
        for _ in range(20):
            x = pow(secrets.randbelow(c - 3) + 2, c - 1 >> s, c)
            if x not in (1, c - 1) and not any((x := x * x % c) == c - 1 for _ in range(s - 1)):
                break
        else:
            return c


shared = prime(1024)                              # a bad random generator: two devices, one common prime
key1, key2 = shared * prime(1024), shared * prime(1024)
start = perf_counter()
g = gcd(key1, key2)
took = (perf_counter() - start) * 1000
print(f"\ntwo keys with {len(str(key1))} digits each and one common prime")
print(f"gcd finds it: {g == shared}, in {took:.1f} ms")
