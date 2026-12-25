---json
{
  "repo": "training",
  "slug": "rop-emporium-ret2win-split",
  "title": "The jump was right and the program still crashed",
  "summary": "Two programs read more than their buffer holds. One crashed until I added a single extra ret. In the other I used an instruction that nobody ever wrote.",
  "tags": ["pwn", "rop", "buffer-overflow"],
  "facts": [
    { "label": "Platform", "value": "ROP Emporium" },
    { "label": "Challenges", "value": "ret2win, split (x86_64)" },
    { "label": "Weakness", "value": "CWE-121, stack buffer overflow" },
    { "label": "Tools", "value": "objdump, gdb, Perl, Python" }
  ],
  "clearance": "public",
  "status": "published",
  "publishedOn": "2026-12-24"
}
---
## The program admits it

```console
$ ./ret2win
…
For my first trick, I will attempt to fit 56 bytes of user input into 32 bytes of stack buffer!
```

There is no source code, but the machine code agrees with the joke. Two numbers don't match:

```asm title="ret2win, part of the function pwnme, my comments"
lea    rax,[rbp-0x20]        ; the buffer: 32 bytes
mov    edx,0x38              ; the length for read: 56
mov    rsi,rax
mov    edi,0x0
call   400590 <read@plt>
```

Behind the 32 bytes lie 8 more with a saved pointer. After those comes the return address, the note that tells the program where to go on when the function is done. So I send 40 letters, and then an address of my choice.

## The right address, and a crash

The program has a function `ret2win` at `0x400756` that prints the flag, and nothing calls it. Forty letters and that address should be enough.

![A terminal. The first try prints "Here's your flag:" and nothing else. gdb shows that it crashed at a movaps instruction, with a stack pointer that ends in 8. The second try has one more address and prints the flag.](/shots/training/rop-ret2win.webp#1026x531 "First try without the flag, a look at the crash, second try with one more ret.")

"Here's your flag", and then nothing. So the jump worked. The program died later, inside the C library, at `movaps`. That instruction stores 16 bytes at once and insists on an address that can be divided by 16. The stack pointer ends in `8`, so it can't be.

Normally nobody has to think about this. A function is entered with `call`, which puts 8 bytes on the stack, and the compiler counts on them. I came in through `ret`, and those 8 bytes were missing.

The repair is one more `ret`. There is one at `0x400755`, the last instruction of `pwnme`. It takes 8 bytes from the stack, goes to the next address, and changes nothing else. 40 letters and two addresses are 56 bytes, exactly as many as the program reads.

## Two halves in different places

The second program, `split`, has no such gift. `usefulFunction` calls `system`, which runs a command, but the command is only `/bin/ls`. The text `/bin/cat flag.txt` is in the file too, and nothing uses it.

On 64-bit Linux a function finds its first argument in `rdi`, one of the small storage places inside the processor. I need an instruction that fills `rdi` from the stack, `pop rdi`. The program doesn't have one.

## An instruction nobody wrote

![A terminal. The bytes 41 5f are pop r15. Starting one byte later, 5f is pop rdi. With a chain of three addresses, split prints the flag, greets me a second time and then crashes.](/shots/training/rop-split.webp#1052x792 "One byte further in, pop r15 turns into pop rdi.")

It does have `pop r15`, and that is two bytes long: `41 5f`. The `41` only means "one of the registers r8 to r15". If I jump one byte further, the processor sees `5f`, and `5f` alone is `pop rdi`. It has no idea where an instruction was meant to begin.

A few useful bytes that end in `ret` are called a gadget. Every `ret` takes the next address from the stack, so a list of addresses works like a small program:

| I send | What happens |
| --- | --- |
| 40 letters | The buffer and the saved pointer are full |
| `0x4007c3` | `pop rdi` takes the next value |
| `0x601060` | The address of `/bin/cat flag.txt` |
| `0x40074b` | `call system`, in the middle of `usefulFunction` |

This is return-oriented programming, or ROP. The stack can't be executed in these files, so I can't bring code of my own. I only bring a new order for the code that is already there.

After the flag, the greeting appears again. The next value on the stack happened to be the address of `main`, so the processor went there too.

## How to fix it

The length has to come from the buffer: `read(0, buffer, sizeof buffer)`. Without the source, I changed the length to 32 inside copies of both files. With the same input they say thank you and end normally.

## What it teaches

A crash doesn't mean that the idea was wrong. If I had only changed the address again and again, I would never have found it. One look at the instruction that crashed was enough.

The files are on [ROP Emporium](https://ropemporium.com/), and its [guide](https://ropemporium.com/guide.html) describes the `movaps` crash as well.
