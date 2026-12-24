---json
{
  "slug": "messages-over-signals",
  "name": "Messages over signals",
  "group": "systems",
  "summary": "Two programs that talk to each other with nothing but Unix signals. No sockets, no pipes, no files.",
  "stack": ["C", "Unix signals"],
  "url": "",
  "status": "published",
  "sort": 34
}
---
![The word Hi as a line that jumps between two levels, sixteen steps, one for each bit.](/shots/projects/signals.webp#1803x361 "The word Hi, as sixteen signals.")

The client cuts every letter into eight bits and sends each one as a signal: `SIGUSR1` is a 0, `SIGUSR2` is a 1.

Signals don't queue. If two of the same kind arrive before the first one is handled, the second one disappears. So the client sends one bit, waits for the server to answer with a signal of its own, and only then sends the next.
