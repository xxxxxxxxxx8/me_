# CryptoHack, General, Mathematics: from the greatest common divisor to the inverse. Start it with: python3 mathematics.py
# The numbers are the ones on https://cryptohack.org/challenges/general/ (--full prints the answers for your own notes)
import sys


def gcd(a, b):
    while b:
        a, b = b, a % b                   # the smaller number, and the remainder
    return a


def extended(a, b):                       # returns g, u, v with a*u + b*v == g
    if b == 0:
        return a, 1, 0
    g, u, v = extended(b, a % b)
    return g, v, u - a // b * v


def inverse(a, m):                        # the number that undoes a multiplication by a, modulo m
    g, u, _ = extended(a, m)
    if g != 1:
        raise ValueError("no inverse, the two numbers have a common divisor")
    return u % m


def show(name, answer, check):
    digits = len(str(abs(answer)))
    print(f"{name:<25}{answer if '--full' in sys.argv else f'{digits} digit' + 's' * (digits > 1):<10}{check}")


if __name__ == "__main__":
    a, b = 66528, 52920
    g = gcd(a, b)
    show("Greatest Common Divisor", g, f"divides both: {a % g == 0 and b % g == 0}")

    p, q = 26513, 32321
    g, u, v = extended(p, q)
    show("Extended GCD", min(u, v), f"p*u + q*v = {p * u + q * v}")

    answer = min(11 % 6, 8146798528947 % 17)
    show("Modular Arithmetic 1", answer, "two remainders, the smaller one")

    answer = pow(273246787654, 65536, 65537)
    show("Modular Arithmetic 2", answer, "Fermat knew it without a calculator")

    d = inverse(3, 13)
    show("Modular Inverting", d, f"3 * d leaves {3 * d % 13} when divided by 13")
