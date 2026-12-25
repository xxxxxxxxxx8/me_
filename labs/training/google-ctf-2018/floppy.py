# Google CTF 2018, Beginner's Quest: Floppy and Floppy 2. run.sh downloads foo.ico and starts this: python3 floppy.py foo.ico
# It opens the ZIP behind the icon and runs www.com, a DOS program, in a small interpreter. The output comes out unchanged,
# so look at it twice: once as it is, and once with "| cat -v".
import sys
import zipfile

code = zipfile.ZipFile(sys.argv[1]).read("www.com")      # Python finds the ZIP behind the picture by itself
memory = bytearray(0x10000)
memory[0x100:0x100 + len(code)] = code                   # DOS loads a .com file at address 0x100 and starts it there
AX, CX, DX, BX, SP, BP, SI, DI = range(8)
reg = [0] * 8
ip, zero = 0x100, False


def word(at):
    return memory[at] | memory[at + 1] << 8


def store(at, value):
    memory[at:at + 2] = (value & 0xFFFF).to_bytes(2, "little")


def push(value):
    reg[SP] = reg[SP] - 2 & 0xFFFF
    store(reg[SP], value)


def pop():
    reg[SP] = reg[SP] + 2 & 0xFFFF
    return word(reg[SP] - 2 & 0xFFFF)


while True:
    op, byte, value = memory[ip], memory[ip + 1], word(ip + 1)
    if op == 0x68: push(value); ip += 3                                                 # push a number
    elif 0x50 <= op <= 0x57: push(reg[op - 0x50]); ip += 1                              # push a register
    elif 0x58 <= op <= 0x5F: reg[op - 0x58] = pop(); ip += 1                            # pop
    elif 0x40 <= op <= 0x4F:                                                            # inc, dec
        r = op & 7; reg[r] = reg[r] + (1 if op < 0x48 else -1) & 0xFFFF; zero = reg[r] == 0; ip += 1
    elif op in (0x2D, 0x35, 0x25):                                                      # sub, xor, and with a number
        reg[AX] = {0x2D: reg[AX] - value, 0x35: reg[AX] ^ value, 0x25: reg[AX] & value}[op] & 0xFFFF
        zero = reg[AX] == 0; ip += 3
    elif op in (0x2C, 0x34):                                                            # the same for the lower half
        low = (reg[AX] - byte if op == 0x2C else reg[AX] ^ byte) & 0xFF
        reg[AX] = reg[AX] & 0xFF00 | low; zero = low == 0; ip += 2
    elif op == 0x30 and byte & 7 == 7:                                                  # xor one byte in memory
        r = byte >> 3 & 7; half = reg[r & 3] >> 8 if r > 3 else reg[r] & 0xFF
        far = memory[ip + 2] if byte >> 6 == 1 else 0; memory[reg[BX] + far] ^= half; ip += 3 if far else 2
    elif op == 0x31 and byte & 0xC7 == 5: store(reg[DI], word(reg[DI]) ^ reg[byte >> 3 & 7]); ip += 2
    elif op == 0x8B and byte & 0xC7 == 4: reg[byte >> 3 & 7] = word(reg[SI]); ip += 2   # read from memory
    elif op == 0x75: ip += 2 + (0 if zero else byte - 256 if byte > 127 else byte)      # jump if not zero
    elif op == 0xC3: ip = pop()                                                         # ret
    elif op == 0xCD and byte == 0x21 and reg[AX] >> 8 == 9:                             # DOS, print until "$"
        sys.stdout.buffer.write(memory[reg[DX]:memory.index(b"$", reg[DX])])
        break
    else:
        sys.exit(f"unknown instruction {op:02x} at {ip:04x}")
print()
