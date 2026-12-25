---json
{
  "slug": "printf",
  "name": "printf, rebuilt",
  "group": "basics",
  "summary": "The function that prints almost everything in C, written with nothing but write. Right on my computer, wrong as a 32-bit program.",
  "stack": ["C", "Make"],
  "url": "",
  "status": "published",
  "sort": 71
}
---
![A terminal. The same three-line program is built twice. The 64-bit one prints 1 2 3, the 32-bit one prints 1 1 1, and the fixed 32-bit one prints 1 2 3 again. A comparison of 100000 lines finds 0 differences.](/shots/projects/printf.webp#740x618 "The same code, built for two kinds of processor.")

`printf("%d apples", 3)` prints a text and fills in the gaps. My version knows nine of the codes after the `%`: for letters, texts, whole numbers, hexadecimal numbers, addresses and the percent sign itself. I compared 100,000 random lines with the system's own `printf`, the text and the returned length. All were the same.

## How many arguments are there?

A C function that takes any number of arguments isn't told how many it got. It works through a list, and each code in the text says what to take next:

```c title="printf.c"
if (**format == 's')
	*count += putstr(va_arg(args, char *));
if (**format == 'i' || **format == 'd')
	*count += putnbr(va_arg(args, int));
```

`va_arg` takes one value and moves on to the next.

## Then I built it for 32 bits

The same program printed `1 1 1` instead of `1 2 3`. This is the reason:

```c
static void	sub_func(char **format, va_list args, int *count)
```

The list is handed to a helper function. On my 64-bit PC, the helper gets the list itself. In a 32-bit program it gets a copy, moves on in the copy, and the next call starts at the first argument again. The C standard leaves this open, so both are allowed. The compiler gave no warning.

The fix is to pass the address of the list, `va_list *args`, and to read from `*args`. I tried it in both versions, and both print `1 2 3`.

## What it doesn't do

It has no widths like `%5d`. It also calls the system once for every letter: six times for that line, where the real one needs a single call.

## What it teaches

"Works on my computer" is one test on one kind of computer. Building for a second one costs a minute.
