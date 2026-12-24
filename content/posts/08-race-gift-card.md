---json
{
  "repo": "bounty",
  "slug": "race-gift-card",
  "title": "One gift card, spent six times",
  "summary": "The shop checked the card, waited a moment, then marked it as used. Six requests fit into that moment.",
  "tags": ["race-condition", "business-logic", "web"],
  "facts": [
    { "label": "Weakness", "value": "CWE-362, race condition" },
    { "label": "Endpoint", "value": "POST /v1/redeem" },
    { "label": "Impact", "value": "Store credit out of nothing" },
    { "label": "Tested on", "value": "Node.js 24 and SQLite in a container" },
    { "label": "Target", "value": "None. This is a lab, not a program" }
  ],
  "clearance": "technique",
  "status": "published",
  "publishedOn": "2026-12-24"
}
---
## The rule

A gift card is worth 50 and works once. Send it twice, one after the other, and the shop says so:

```http title="The second try"
POST /v1/redeem HTTP/1.1
Content-Type: application/json

{"code":"WINTER-50"}

HTTP/1.1 409 Conflict
Content-Type: application/json

{"error":"this card was already used"}
```

This only shows that the rule holds when the first request is *finished*.

## Six at once

In Burp, I send the request to Repeater six times, put the tabs into one group, and pick **Send group in parallel**. Burp holds back the last byte of each request and lets all six go together.

![Burp Repeater with a red tab group called gift card. The button says Send group (parallel). The answer in one tab is added 50, balance 300.](/shots/race-giftcard.webp#1800x1190 "Six tabs, six times 200 OK, and a balance of 300 from a card worth 50.")

## The gap

```js title="server.mjs"
const card = db.prepare('select * from cards where code = ?').get(code);
if (!card || card.used) return gone;
await writeAuditLog();                                  // everyone who got this far is waiting here
pay(card.amount);
db.prepare('update cards set used = 1 where code = ?').run(code);
```

The code looks first and writes later. Between the two it waits for another service, 40 milliseconds in this lab. All six requests look at the card while it is still unused.

Node.js runs one piece of JavaScript at a time, and people sometimes take that as protection. It isn't. Every `await` lets the next request in.

## How to fix it

Look and write in one step, and let the database choose the winner:

```js title="The fixed route"
const card = db.prepare('update cards set used = 1 where code = ? and used = 0 returning amount').get(code);
if (!card) return gone;
```

| Eight requests at once | `200` | `409` | Balance |
| --- | ---: | ---: | ---: |
| Broken route | 8 | 0 | **400** |
| Fixed route | 1 | 7 | 50 |

## Where I look for this

- Anything that should happen once: coupons, gift cards, votes, invites, withdrawals, "claim your reward".
- Limits that are counted: free trials, seats, tries at a login code.
- Steps that call a payment or mail service in the middle. The slower the service, the wider the gap.

I use my own accounts and stop at two. The second success already proves it.
