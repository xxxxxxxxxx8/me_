---json
{
  "repo": "ctf",
  "slug": "tic-tac-no",
  "title": "The perfect bot that played for me",
  "summary": "A bot that never loses at tic-tac-toe. A move in column -22 changed its letter to mine, and then it won the game for me.",
  "tags": ["pwn", "out-of-bounds", "c"],
  "facts": [
    { "label": "Event", "value": "LA CTF 2026" },
    { "label": "Author", "value": "pstorm" },
    { "label": "Solved", "value": "After the event, from the public archive" },
    { "label": "Weakness", "value": "CWE-787, write outside an array" },
    { "label": "Tools", "value": "nm, Python" }
  ],
  "clearance": "ended",
  "status": "published",
  "publishedOn": "2026-12-24"
}
---
## The challenge

> Tic-tac-toe is a draw when played perfectly. Can you be more perfect than my perfect bot?

The program shows the flag when I win. The bot looks at every possible game before it moves, so by the rules I never will. The source comes with it.

## A check that lets the worst case through

```c title="chall.c"
int index = (x-1)*3+(y-1);
if(index >= 0 && index < 9 && board[index] != ' '){
   printf("Invalid move.\n");
}else{
   board[index] = player; // Should be safe, given that the user cannot overwrite tiles on the board
   break;
}
```

Read the condition slowly. A move is refused when the square is on the board *and* taken. A square that isn't on the board at all goes to `else`, and the program writes an `X` there.

So I can put one `X` anywhere near the board. What is near the board?

```console
$ nm chall | grep -E ' (board|computer|player)$'
0000000000004068 B board
0000000000004051 D computer
0000000000004050 D player
```

`computer` is the letter the bot plays with. It sits 23 bytes before the board, so I need index -23. Row 1, column -22 gives exactly that.

## One move

![A terminal. I enter row 1, column -22. The bot answers with an X in the middle. I play the top left corner, the bot takes the bottom right, and the program prints the flag.](/shots/tic-tac-no.webp#1026x879 "The bot plays the middle, I play a corner, and the bot completes my line.")

After the first move the bot plays `X`, like me. It still picks the best square every time. It takes the middle, then finishes the diagonal I started. The program finds three `X` in a row and that is my letter.

## Solve script

```python title="solve.py"
import subprocess

moves = [(1, -22)]                                        # board[-23] is the bot's own mark
moves += [(r, c) for r in (1, 2, 3) for c in (1, 2, 3)]   # then take the first free square
text = "".join(f"{r}\n{c}\n" for r, c in moves)
print(subprocess.run(["./chall"], input=text, capture_output=True, text=True).stdout)
```

## How to fix it

Refuse first, and check what was typed instead of what was calculated:

```c
if (x < 1 || x > 3 || y < 1 || y > 3 || board[index] != ' ') {
```

Checking only `index` would still be wrong. Row 1, column 5 lands on square 4, which exists, although column 5 doesn't.

## What it teaches

One byte is enough if you choose the right one. I didn't have to crash anything or take over the program, only change what it believed about itself.

The files are in the [LA CTF archive](https://github.com/uclaacm/lactf-archive), under 2026.
