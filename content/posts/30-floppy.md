---json
{
  "repo": "training",
  "slug": "floppy",
  "title": "The program printed its secret and painted over it",
  "summary": "An icon with a ZIP behind it, a DOS program made only of letters you can type, and a flag that was on the screen for less than a blink.",
  "tags": ["reversing", "forensics", "dos", "terminal"],
  "facts": [
    { "label": "Platform", "value": "Google CTF 2018, Beginner's Quest" },
    { "label": "Challenges", "value": "Floppy, Floppy 2" },
    { "label": "Solved", "value": "After the event, from the public archive" },
    { "label": "Weakness", "value": "CWE-150, control characters that change what you see" },
    { "label": "Tools", "value": "file, unzip, objdump, DOSBox, Python" }
  ],
  "clearance": "public",
  "status": "published",
  "publishedOn": "2026-12-24"
}
---
## An icon that is too heavy

The challenge is one file from an old floppy disk, `foo.ico`. It opens as a small icon, 32 by 32 pixels. Such an icon needs about 760 bytes. This one has 1,414.

```console
$ unzip foo.ico
Archive:  foo.ico
warning [foo.ico]:  765 extra bytes at beginning or within zipfile
…
$ ls
driver.txt  foo.ico  www.com
```

A program that shows pictures reads a file from the front. A ZIP keeps its table of contents at the end, so `unzip` starts there. Glue the two together, and both are happy with the same file. The first flag is in `driver.txt`.

## A program you could type

`www.com` is a DOS program of 225 bytes, and apart from three line break characters you could type every byte of it on a keyboard. It starts like this:

```text
hD7X-t6ug_hl(]Wh8$^15GG1-hbrX5prPYGW^QFIuxYGFK…
```

To an old processor, `h` means "put the next number on the stack", `X` means "take it back" and `-` means "subtract". So you can write a program with letters only, as long as you get by with the instructions that happen to have a letter.

The call to DOS doesn't have one. That is why the program first repairs itself. It calculates the missing bytes and writes them into its own code, and then it decodes the text it wants to print. Reading the file isn't enough. The real program only exists while it runs.

## Letting it run

The code uses only 16 kinds of instructions. I wrote a small interpreter for exactly those in Python, so nothing foreign ran on my computer. To be sure that I got it right, I also started the program in DOSBox, and both gave me the same bytes:

![A DOS screen. The program prints one sentence, The Foobanizer9000 is no longer on the OffHub DMZ. Its output is then sent to a file, and the file has 150 bytes.](/shots/training/floppy-dos.webp#846x392 "One sentence on the screen, 150 bytes in the file.")

The sentence has 50 characters. Where are the other 100?

## The cursor goes back

![A terminal. The script prints only the sentence. Through cat -v, a flag, control characters and garbage appear in front of it. Below, a file note.sh looks like a comment, but cat -v shows a touch command in front of it, and running it creates a file called surprise.](/shots/training/floppy-cat.webp#1078x386 "The same output twice. hide is my own filter that cuts the flag short.")

`cat -v` makes invisible characters visible. `^M` is the carriage return. It sends the cursor back to the start of the line, and whatever comes next is written on top.

So the program prints the flag, goes back, prints garbage, goes back, and prints the harmless sentence over everything. It even adds ten spaces, to wipe out what was longer than the sentence. The secret really was on the screen, for less than a blink.

## It still works today

The file `note.sh` in the picture is mine. `cat` shows a comment that says "nothing to see here". In front of the comment there is a command, and a carriage return hides it from my eyes. The shell doesn't look at a screen. It runs the command, and the file `surprise` appears.

The same works with log files. Whoever can write a control character into a log decides what the administrator sees.

## What to do about it

- Look at a downloaded script with `cat -v` before you run it.
- When your program prints text from strangers, make the control characters visible first. In Python, `repr(text)` does it.
- When an output looks too short, count the bytes: `wc -c`.

## What it teaches

A screen shows how things ended, and not everything that was sent. The number 150 was the only hint I needed.

The file is in the [Google CTF archive](https://github.com/google/google-ctf/tree/main/2018/beginners/misc-floppy).
