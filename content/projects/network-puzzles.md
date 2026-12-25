---json
{
  "slug": "network-puzzles",
  "name": "Network puzzles",
  "group": "systems",
  "summary": "Ten small networks that don't work yet. I fill in the addresses, masks and routes until every machine can reach the others.",
  "stack": ["TCP/IP", "Subnetting", "Routing"],
  "url": "",
  "status": "published",
  "sort": 38
}
---
![One level of the puzzle page. Two routers connect a home computer, an office computer and the internet. The bar on top says OK for all three goals.](/shots/projects/network-puzzles.webp#1770x1643 "Level 8 with my answer. I could change the white fields, the grey ones are fixed.")

Every level is a page that checks the answer. The page isn't mine, the ten solutions are, and together they reach all 31 goals.

## 64 addresses for three networks

In this level the internet knows one thing: `149.29.110.0/26` is behind router R1. The `/26` says that the first 26 bits never change. The other six leave 64 addresses, from .0 to .63.

Three networks have to share them without overlapping, or a router wouldn't know which cable to use. The mask of the home computer is fixed and means blocks of 16, so I cut the 64 into four:

| Addresses | Who uses them |
| --- | --- |
| .0 to .15 | The home computer and router R2 |
| .16 to .31 | The office computer and router R2 |
| .32 to .47 | Nobody |
| .48 to .63 | The cable between the two routers |

The first and last address of a block are reserved. That leaves room for 14 machines in each.

## The way back

Sending is the easy half. The answer needs a route too. To see it fail, I took the line `149.29.110.0/26 => 149.29.110.49` out of R1:

```text title="The log of the page, shortened"
on I : destination reached
reverse way : I -> C (149.29.110.30)
…
on R1 : route match 0.0.0.0/0
on R1 : send to gateway 163.64.250.1 through interface R12
on I : loop detected
```

The office reaches the internet, but R1 no longer knows the office. It sends the answer back to where it came from.

## What it teaches

Silence doesn't prove that a message got lost. It may have arrived, and only the answer didn't come home. I remember that when a server doesn't reply to a test.
