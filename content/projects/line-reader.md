---json
{
  "slug": "line-reader",
  "name": "Line reader",
  "group": "basics",
  "summary": "A C function that hands out a file line by line. The hard part is what to do with the bytes that belong to the next line.",
  "stack": ["C"],
  "url": "",
  "status": "published",
  "sort": 72
}
---
![A terminal. A file with four lines comes out in four calls, the fifth says nothing left. Four buffer sizes give the same lines as the system. A line of 160000 letters takes 2.14 seconds, and 0.02 seconds after a fix.](/shots/projects/line-reader.webp#818x647 "At the bottom: the same long lines, before and after a fix.")

Call this function and you get the first line of a file. Call it again and the next one comes, until nothing is left.

## Where does the rest go?

The system reads files in blocks, not in lines. The first 10 bytes of the file above are `one`, `two`, an empty line and the `f` of the last line. The first call may only return `one`. The rest has to wait until the next call, but normal variables are gone when a function ends.

In C, the word `static` helps: such a variable keeps its value between calls.

```c title="the heart of the function"
static t_list	*list = NULL;

add_line_to_list(&list, fd);
line = construct_line(list);
next_line(&list);
```

The first step reads pieces until one contains a line break. The second puts them together. The third keeps what comes after the break.

I compared it with the system's own `getline`, on five files and with six buffer sizes, from one byte to a million. Every line was the same.

## Long lines are slow

Twice as many letters took four times as long. For each new piece, the code walks through all earlier ones to find the end. In a copy, I let it remember the last piece instead. A line of 160,000 letters went from 2.14 seconds to 0.02.

## What is still wrong

- A zero byte means "end of text" in C, so everything behind it in the same piece is lost.
- A second version reads several files in turns. Its table has 1,024 places, and it never checks that the file number fits.

## What it teaches

Correct isn't the same as fast enough. Double the input and measure again: that shows it in a minute.
