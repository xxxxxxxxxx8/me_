---json
{
  "repo": "training",
  "slug": "protostar-format-strings",
  "title": "printf counted to 64 and wrote it where I wanted",
  "summary": "printf prints a text and also follows the instructions inside it. When the text is mine, I can read, write and finally choose what the program runs.",
  "tags": ["pwn", "format-string", "c"],
  "facts": [
    { "label": "Platform", "value": "Protostar, exploit.education" },
    { "label": "Challenges", "value": "Format Zero, Two and Four" },
    { "label": "Author", "value": "Andrew Griffiths" },
    { "label": "Weakness", "value": "CWE-134, a format string from outside" },
    { "label": "Tools", "value": "gcc, nm, objdump, Perl" }
  ],
  "clearance": "public",
  "status": "published",
  "publishedOn": "2026-12-24"
}
---
## The wrong line

```c title="Format Two"
fgets(buffer, sizeof(buffer), stdin);
printf(buffer);

if(target == 64) {
    printf("you have modified the target :)\n");
```

`printf` does more than print. Its first argument is a format, and every `%` in a format is an instruction: `%d` means "put a number here". In this program the format is whatever I type.

Nothing in the code changes `target`. It is 0 when the program starts, and it should still be 0 at the `if`.

## A text that grows

Format Zero is the gentle start. It uses `sprintf`, which follows the same rules but writes into a buffer, here one of 64 bytes. The variable behind that buffer should become `0xdeadbeef`, and the page asks for less than ten bytes of input.

```console
$ ./format0 $(perl -e 'print "%64d\xef\xbe\xad\xde"')
you have hit the target correctly :)
…
```

`%64d` prints a number and fills it up with spaces to 64 characters. Four letters of mine become 64, and the next four bytes land behind the buffer. A check on the length of my input would have seen eight harmless bytes.

## Reading: where does printf get its numbers?

A 32-bit program puts the arguments of a function on the stack, the memory for short notes. Here nobody passed a number, so `printf` takes what happens to be there. In Format Two, that is the buffer with my own text. The first command in the picture shows it: `AAAA %x` prints `AAAA 41414141`, and `41` is the letter A.

So the first four letters I type are the first argument, the next four are the second, and so on. I can hand `printf` anything I like.

## Writing: the instruction %n

One instruction writes instead of printing. `%n` stores how many characters have been printed so far, at the address it gets as its argument.

![A terminal. AAAA and a percent x print 41414141. The variable target is at 0804c028. With the address and percent n, target is 4. With JUNK, the address, percent 56d and percent n, the program says the target was modified.](/shots/training/protostar-format-two.webp#1026x386 "First 4, then 64. The odd characters in the output are the address itself.")

`nm` says that `target` is at `0804c028`. I type that address backwards, the way this processor stores numbers, and `%n` behind it. Four characters were printed before the `%n`, so `target` becomes 4.

For 64 I add `JUNK`, four letters for `%56d` to use as its number. Then 4 for `JUNK`, 4 for the address and 56 for the padded number make 64.

## Choosing what runs

Format Four has no variable to change. After my text it calls `exit(1)`, and there is a function `hello` that nobody calls.

`exit` belongs to the C library. The program looks up its address in a table every time, the global offset table, and that table can be written.

![A terminal. The table entry for exit is at 0804c014 and hello is at 080491a6. A text with two addresses and two percent hhn is sent to the program, which prints: code execution redirected, you win.](/shots/training/protostar-format-four.webp#1156x328 "The program calls exit and gets hello.")

The entry already starts with `0804`, so I only replace its lower two bytes with `91` and `a6`. `%hhn` writes a single byte. The 16 characters in front and 129 more make 145, which is `0x91`. Another 21 make 166, which is `0xa6`.

## How to fix it

Give `printf` a format of your own, and my text is only text:

```c
printf("%s", buffer);
```

The fixed versions of Two and Four print my input letter by letter, `%n` included. Three nets for the day somebody forgets:

- `gcc -Wformat=2` warns about exactly this line. `-Wall` said nothing about it.
- With `-O2 -D_FORTIFY_SOURCE=2` the program stopped itself: `%n in writable segments detected`.
- With `-Wl,-z,relro,-z,now` the table is read-only once the program runs, and Format Four only crashed.

## What it teaches

Text from outside is data. As soon as a function reads it as instructions, the sender writes a part of the program. SQL injection and command injection are the same sentence in other languages.

The levels are on [exploit.education](https://exploit.education/protostar/format-zero/). I compiled their published source as 32-bit programs without protections.
