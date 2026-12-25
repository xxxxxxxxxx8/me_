---json
{
  "slug": "stack-language",
  "name": "Stack language interpreter",
  "group": "basics",
  "summary": "A program that runs a tiny language where every calculation happens on one stack, and one division that crashed it.",
  "stack": ["C"],
  "url": "",
  "status": "published",
  "sort": 76
}
---
![A terminal. A short program adds 7 and 5 and multiplies by 3, the answer is 36. Another one prints the word stack. Dividing by zero gives a clear message with the line number. Dividing the smallest number by -1 crashes, and the fixed version says the result is too large.](/shots/projects/stack-language.webp#740x821 "Four small programs, one crash and the fix.")

An interpreter reads a program and runs it line by line. This one understands a very small language. There are no variables, only one stack: `push` puts a number on top, and `add` takes the top two away and puts their sum back.

## One table for all words

How does a program get from the word `add` to the right piece of code? With a table. In C, a function can be stored like a number, so each row has a word and the function that belongs to it:

```c title="interpreter.c"
instruction_t func_list[] = {
	{"push", add_to_stack},
	{"pall", print_stack},
	…
	{"add", add_nodes},
```

The program looks for the word and calls what stands next to it. There are 15 rows. A new instruction needs one function and one more row, and nothing else has to change. If something is wrong, the message names the line: `L3: division by zero`.

## The other division that can't work

Zero is checked, but there is a second case. A normal number in C goes from -2,147,483,648 to 2,147,483,647, so there is one more below zero than above. Divide the smallest one by -1, and the result doesn't fit. The processor doesn't round it, it stops the program. That also happens with the rest of a division, `mod`.

In a copy I added a check for these two numbers, and now there is a message instead of a crash.

Smaller things are open. A lone `push -` counts as 0, and a number that is too large turns into another one without a warning.

## What it teaches

Dividing by zero is the mistake everyone checks for. The interesting inputs are at the ends: the smallest number, the largest, and one beyond.
