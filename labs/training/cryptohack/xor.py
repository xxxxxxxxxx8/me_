# CryptoHack, General, XOR: XOR Starter, XOR Properties, Favourite byte, "You either know, XOR you don't".
# Start it with: python3 xor.py. The values are the ones on https://cryptohack.org/challenges/general/
import re
import sys
from itertools import cycle


def xor(data, key):                                  # the key starts again when it is shorter than the data
    return bytes(a ^ b for a, b in zip(data, cycle(key)))


def show(name, answer, note=""):                     # --full prints the whole answer, for your own notes
    text = answer.decode()
    print(f"{name:<18}{text if '--full' in sys.argv else text[:9] + '…'}{note}")


show("XOR Starter", b"crypto{" + xor(b"label", [13]) + b"}")

key1 = bytes.fromhex("a6c8b6733c9b22de7bc0253266a3867df55acde8635e19c73313")
key2_and_3 = bytes.fromhex("c1545756687e7573db23aa1c3452a098b71a7fbf0fddddde5fc1")
locked = bytes.fromhex("04ee9855208a2cd59091d04767ae47963170d1660df7f56f5faf")
show("XOR Properties", xor(xor(locked, key1), key2_and_3))

locked = bytes.fromhex("73626960647f6b206821204f21254f7d694f7624662065622127234f726927756d")
for byte in range(256):                              # only 256 keys exist, so try them all
    if xor(locked, [byte]).startswith(b"crypto{"):
        show("Favourite byte", xor(locked, [byte]), f"  the byte was {byte}")

locked = bytes.fromhex("0e0b213f26041e480b26217f27342e175d0e070a3c5b103e2526217f27342e175d0e077e263451150104")
start = xor(locked[:7], b"crypto{")                  # message ^ known text = key
# The eighth letter is not known. Keep the ones that give a clean answer; only one of them makes a word.
good = [chr(c) for c in range(33, 127) if re.fullmatch(rb"crypto\{\w+\}", xor(locked, start + bytes([c])))]
show("You either know", xor(locked, start + b"y"), f"  {start.decode()} and one of {''.join(good)}")
