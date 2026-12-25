# The trick from "You either know, XOR you don't" on a real file: python3 known_start.py any-picture.png
import secrets
import sys
from itertools import cycle


def xor(data, key):
    return bytes(a ^ b for a, b in zip(data, cycle(key)))


picture = open(sys.argv[1], "rb").read()
key = secrets.token_hex(4).encode()                          # eight random letters
locked = xor(picture, key)

found = xor(locked[:8], b"\x89PNG\r\n\x1a\n")                # every PNG file starts with these eight bytes
print("locked with", key.decode(), "and found", found.decode())
print("the whole picture is back:", xor(locked, found) == picture)
