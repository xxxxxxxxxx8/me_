---json
{
  "slug": "dining-philosophers",
  "name": "Dining philosophers",
  "group": "systems",
  "summary": "Five threads, five forks, and nobody may starve: the classic deadlock puzzle, solved in C.",
  "stack": ["C", "POSIX threads"],
  "url": "",
  "status": "published",
  "sort": 33
}
---
![Five rows of coloured blocks over time. Each philosopher eats, sleeps and thinks, and two neighbours never eat at once.](/shots/projects/philosophers.webp#1803x483 "A real run. Two neighbours never eat at the same time.")

Every philosopher is a thread and every fork is a mutex. If everybody picked up the left fork first, everybody would wait forever for the right one.

- Every second philosopher starts with the other hand, so the circle never closes.
- Each one thinks for a moment after a nap, which leaves the forks to the neighbours.
- An extra thread watches for anybody who has waited too long.

This is the same kind of gap I look for in web apps: [one gift card, spent six times](/bounty/race-gift-card).
