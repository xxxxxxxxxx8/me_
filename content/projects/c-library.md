---json
{
  "slug": "c-library",
  "name": "My own C library",
  "group": "basics",
  "summary": "43 small functions that C programs use all day, written from scratch, and compared with the ones on my system.",
  "stack": ["C", "Make"],
  "url": "",
  "status": "published",
  "sort": 70
}
---
![A terminal. The library holds 43 functions. A copy from front to back turns abcdefgh into abababab, my memmove gives ababcdef like the system. 1201792 calls compared, 0 different. The system's calloc refuses a huge request, mine gives memory.](/shots/projects/c-library.webp#766x502 "The last lines show the mistake I found.")

C comes with a set of small functions: measure a text, copy memory, turn a number into text. I wrote 43 of them myself. They use nothing from the system but `malloc` and `free` for memory, and `write` for output.

## Copying memory onto itself

`memmove` copies bytes from one place to another, and the two places may overlap. Move `abcdef` two steps to the right, and a copy from front to back writes over letters it still needs. So when the target lies behind the source, my version starts at the end:

```c title="memmove.c"
if (s < d)
{
	s += len;
	d += len;
	while (len--)
		*--d = *--s;
}
```

## Does it do the same?

I called 19 of the functions with random input and compared every answer with the system's own version, or with a simple one where my system has none. After 1.2 million calls there was no difference.

## What random input didn't find

`calloc` gets a number of blocks and a block size, and reserves both multiplied. My version trusts that result:

```c title="calloc.c"
s = malloc(count * size);
```

A number in C has a largest value and starts again at zero after it. If I ask for 9,223,372,036,854,775,809 blocks of 2 bytes, the result is 2. The program believes it has a huge piece of memory and writes far past the end. The system refuses such a request. One line before the `malloc` is enough:

```c
if (size != 0 && count > (size_t)-1 / size)
	return (NULL);
```

## What it teaches

Random tests find the mistakes that happen often. For the rare ones, I have to ask what the largest possible input does.
