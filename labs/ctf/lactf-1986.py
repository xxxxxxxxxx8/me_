# lactf-1986, LA CTF 2026. Run it next to CHALL.EXE, copied out of the floppy image.
data = open("CHALL.EXE", "rb").read()
ds = data.index(b"UCLA NetSec") - 0x22       # main() prints the string at ds:0022
enc = data[ds + 0x146 : ds + 0x146 + 0x49]    # and copies 73 bytes from ds:0146

def seed_of(text):                           # sub_0010: h = h * 67 + c, kept to 20 bits
    h = 0
    for c in text: h = (h * 67 + c) & 0xFFFFF
    return h

def step(x):                                 # sub_007b: shift right, new bit 19 = bit 0 xor bit 3
    return x >> 1 | ((x ^ x >> 3) & 1) << 19

tried = 0
for start in range(1 << 20):
    x, out = start, bytearray()
    for i, c in enumerate(enc):
        x = step(x)
        out.append(c ^ x & 0xFF)
        if i < 6 and out[i] != b"lactf{"[i]: break
    else:
        tried += 1
        if seed_of(out) == start: print(f"seed {start:05x}: {out.decode()}")
print(tried, "seeds begin with lactf{, and only one of them hashes back to itself")
