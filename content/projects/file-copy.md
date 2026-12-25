---json
{
  "slug": "file-copy",
  "name": "Files in C",
  "group": "basics",
  "summary": "Tiny programs about reading, writing and variables. One of them says it wrote 18,446,744,073,709,551,615 letters.",
  "stack": ["C"],
  "url": "",
  "status": "published",
  "sort": 73
}
---
![A terminal. One program reads the same file through two numbers, 3 and 4, and 4 starts at the beginning again. In a locked folder, the second program says it could not write, then that it wrote 18446744073709551615 letters, exit code 0. The fixed one stops with exit code 1.](/shots/projects/file-copy.webp#896x676 "Top: one file opened twice. Bottom: an error that nobody stops, and the fix.")

Eleven small programs from when I learned how C reads and writes files, and where its variables live. Most of them rebuild examples from two good articles, one about [files](https://www.codequoi.com/en/handling-a-file-by-its-descriptor-in-c/) and one about [variables](https://www.codequoi.com/en/local-global-static-variables-in-c/).

## One file, opened twice

When a program opens a file, the system answers with a number, the file descriptor. It also remembers how far each number has read. This example opens one file twice and reads 100 bytes three times:

```c title="read4.c"
fd1 = open("cat.txt", O_RDONLY);
fd2 = open("cat.txt", O_RDONLY);
…
read_and_print_100(fd1);
read_and_print_100(fd1);
read_and_print_100(fd2);
```

The second read goes on where the first one stopped. The third starts at the beginning again. So the place belongs to each opening, not to the file.

One mistake in it is mine: I typed the wrong code for "colour off", so everything below it in the picture keeps a pale blue.

## The error that went on

This one writes a sentence into a new file, and it does look for errors:

```c title="open.c"
int fd = open("note.txt",O_CREAT| O_WRONLY| O_TRUNC , 0664);
if(fd == -1)
{
    printf("could not open or create the file \n");
}
```

I ran it in a folder where it may not write. It printed the message and carried on, with a file that was never opened. The huge number at the end is minus one, read as a number without a sign. Then it told the system that all went well: exit code 0.

One line after the message fixes it: `return (1);`.

## What it teaches

Printing a message isn't the same as handling an error. When I read code now, I look at what happens after the message.
