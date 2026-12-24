---json
{
  "slug": "sorting-with-two-stacks",
  "name": "Sorting with two stacks",
  "group": "systems",
  "summary": "Puts numbers in order with two stacks and eleven allowed moves, in as few of them as it can.",
  "stack": ["C", "WebAssembly"],
  "url": "",
  "status": "published",
  "sort": 35
}
---
![Coloured bars in two piles. The right one has the shape of an hourglass, and a small sorted pile grows on the left.](/shots/projects/sorting.webp#800x450 "Halfway back: the biggest number is always near one of the ends.")

A window slides over the numbers, smallest first, and pushes them to the second stack, where they end up in the shape of an hourglass. From then on the biggest one is always close to an end, so the way back is short. [Watch it sort](/shots/projects/sorting-play.webp).

| Numbers | Moves on average |
| --- | ---: |
| 100 | 565 |
| 500 | about 5,090 |

The lists are random, and a second program plays every answer back to check that it is really sorted.
