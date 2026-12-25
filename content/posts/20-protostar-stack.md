---json
{
  "repo": "training",
  "slug": "protostar-stack",
  "title": "The 65th letter belongs to the next variable",
  "summary": "A buffer holds 64 letters and nobody counts them. Five small programs, from changing one number to choosing which function runs next.",
  "tags": ["pwn", "buffer-overflow", "c"],
  "facts": [
    { "label": "Platform", "value": "Protostar, exploit.education" },
    { "label": "Challenges", "value": "Stack Zero to Stack Four" },
    { "label": "Author", "value": "Andrew Griffiths" },
    { "label": "Weakness", "value": "CWE-121, stack buffer overflow" },
    { "label": "Tools", "value": "gcc, gdb, nm, Perl" }
  ],
  "clearance": "public",
  "status": "published",
  "publishedOn": "2026-12-24"
}
---
## A copy without a limit

```c title="Stack Zero"
volatile int modified;
char buffer[64];

modified = 0;
gets(buffer);

if(modified != 0) {
    printf("you have changed the 'modified' variable\n");
```

Nothing touches `modified` after it is set to 0, so that message should never appear. But `gets` reads a whole line, however long it is. It can't know that there is room for only 64 bytes.

## What lies behind the buffer

Both variables live on the stack, the part of memory where a function keeps its notes while it runs. The machine code says where exactly:

```asm title="objdump -d -M intel stack0, my comments"
mov    DWORD PTR [ebp-0x4],0x0     ; modified = 0
lea    eax,[ebp-0x44]              ; here starts buffer
```

`0x44` minus `0x4` is 64. The buffer ends where `modified` begins, so letter 65 lands in `modified`.

## Five levels, one new idea each

The last two programs contain a function called `win`, and nothing in them ever calls it. That is my job.

| Level | What I send after 64 letters | What is new |
| --- | --- | --- |
| Zero | Any letter | I can change a variable I have no access to |
| One | `dcba` | I can choose its value |
| Two | `\n\r\n\r` | The text can come from the environment, the settings a program inherits from the shell |
| Three | The address of `win` | The variable holds the address of a function, so I choose what runs |
| Four | Four more letters, then the address of `win` | There is no variable left, and it still works |

![A terminal. Five commands, one for each level, and each program answers with its success message. The last one also ends with a segmentation fault.](/shots/training/protostar-stack.webp#1000x560 "All five levels. The x64 in Perl means: repeat this letter 64 times.")

Level One asks for the number `0x61626364`, and those four bytes are the letters `abcd`. I have to send them backwards, because this kind of processor stores the lowest byte of a number first, which is called little endian. Addresses work the same way: `nm` prints `08049186`, and I send `86 91 04 08`.

## When there is no variable left

Stack Four has a buffer and nothing else. Something lies behind it all the same. Whenever a function is called, the processor notes where to go on afterwards. That note is the return address, and it is on the stack too. Four bytes sit in front of it, an old pointer that `main` puts back before it ends.

![A terminal with gdb. Four rows of memory are filled with 41. The fifth row starts with 42424242, followed by 08049176.](/shots/training/protostar-return.webp#1000x357 "41 is A, 42 is B. Behind them, where the way back should be, stands the address of win.")

At the end of `main` the processor reads that number and goes on there. The crash after the message belongs to it: `win` wants to return as well, and nobody left it an address.

## What changed since 2011

The original virtual machine is from 2011. I compiled the published source instead, as 32-bit programs with the protections off.

With GCC's own stack layout, the same trick crashed Stack Four at `0x8aebfb1e`, a number I never sent. A current GCC ends `main` differently. It takes the stack pointer from a saved copy, my letters had replaced that copy, and so the processor looked for its way back in the wrong place. The option `-mpreferred-stack-boundary=2` brings back the simple ending.

With `-fstack-protector-strong`, the 65 letters for Stack Zero only print `Try again?` and then `*** stack smashing detected ***: terminated`. GCC had moved `modified` to the other side of the buffer, and it checks a random number behind the buffer before the function may return.

## How to fix it

Say how much room there is:

```c
fgets(buffer, sizeof buffer, stdin);
```

I sent 200 letters to the fixed programs. Stack Zero says `Try again?`, and Stack Four ends normally. A current GCC doesn't even accept the old line: `implicit declaration of function 'gets'; did you mean 'fgets'?`

## What it teaches

It is the same mistake five times. How bad it is depends only on what happens to lie behind the buffer, and behind every buffer on the stack there is, sooner or later, a return address.

The source of every level is on [exploit.education](https://exploit.education/protostar/).
