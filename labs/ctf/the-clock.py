# the-clock, LA CTF 2026. Needs pycryptodome.
from hashlib import md5
from math import gcd, isqrt
from Crypto.Cipher import AES
from Crypto.Util.Padding import unpad

G = (13187661168110324954294058945757101408527953727379258599969622948218380874617,
     5650730937120921351586377003219139165467571376033493483369229779706160055207)
A = (13109366899209289301676180036151662757744653412475893615415990437597518621948,
     5214723011482927364940019305510447986283757364508376959496938374504175747801)
B = (1970812974353385315040605739189121087177682987805959975185933521200533840941,
     12973039444480670818762166333866292061530850590498312261363790018126209960024)
C = bytes.fromhex("d345a465538e3babd495cd89b43a224ac93614e987dfb4a6d3196e2d0b3b57d9")

# On the clock x^2 + y^2 = 1, so p divides x^2 + y^2 - 1 for every point we were given.
p = gcd(*(x * x + y * y - 1 for x, y in (G, A, B)))
for small in range(2, 1000):                 # a small extra factor can hide in the gcd
    while p % small == 0: p //= small
print("p     =", p)
assert p % 4 == 3                            # then the clock has p + 1 points

def add(P, Q): return (P[0] * Q[1] + P[1] * Q[0]) % p, (P[1] * Q[1] - P[0] * Q[0]) % p

def mul(P, n):
    R = (0, 1)
    while n:
        if n & 1: R = add(R, P)
        P, n = add(P, P), n >> 1
    return R

n, factors, f = p + 1, {}, 2
while n > 1:
    while n % f == 0: factors[f] = factors.get(f, 0) + 1; n //= f
    f += 1
print("p + 1 =", " * ".join(f"{q}^{e}" if e > 1 else str(q) for q, e in factors.items()))

def small_log(P, Q, q):                      # k with k*P = Q, when P has a small order q
    m = isqrt(q) + 1
    seen, R = {}, (0, 1)
    for j in range(m): seen.setdefault(R, j); R = add(R, P)
    back = mul(P, q - m % q)
    for i in range(m):
        if Q in seen: return (i * m + seen[Q]) % q
        Q = add(Q, back)

secret, mod = 0, 1                           # Pohlig-Hellman: one prime at a time, then CRT
for q, e in factors.items():
    base, x = mul(G, (p + 1) // q), 0
    for i in range(e):
        rest = add(A, mul(G, p + 1 - x))
        x += small_log(base, mul(rest, (p + 1) // q ** (i + 1)), q) * q ** i
    secret += mod * ((x - secret) * pow(mod, -1, q ** e) % q ** e)
    mod *= q ** e
assert mul(G, secret) == A
print("key   =", secret)

x, y = mul(B, secret)
print("flag  =", unpad(AES.new(md5(f"{x},{y}".encode()).digest(), AES.MODE_ECB).decrypt(C), 16).decode())
