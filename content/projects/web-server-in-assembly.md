---json
{
  "slug": "web-server-in-assembly",
  "name": "Web server in assembly",
  "group": "systems",
  "summary": "244 lines of x86-64 assembly that send a page to your browser and need nothing but the Linux kernel.",
  "stack": ["x86-64 assembly", "NASM", "Linux"],
  "url": "",
  "status": "published",
  "sort": 32
}
---
![A browser showing the page that the assembly web server sends.](/shots/projects/assembly.webp#1520x388 "No library in between, only system calls.")

There is no C library and no framework. The program opens a socket, waits, reads the request and sends the page, one system call after the other.

It is the last of three steps I took to learn assembly. The first adds two numbers with a few `mov`, the second counts to nine and spots the even ones.
