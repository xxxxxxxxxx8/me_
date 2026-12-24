---json
{
  "repo": "ctf",
  "slug": "narnes-and-bobles",
  "title": "Buying a 1,000,000 book with 1,000",
  "summary": "One price in the shop's catalogue was a text and not a number. With that book in the order, the total stopped being a number too, and nothing was too expensive any more.",
  "tags": ["web", "javascript", "business-logic"],
  "facts": [
    { "label": "Event", "value": "LA CTF 2026" },
    { "label": "Author", "value": "r2uwu2" },
    { "label": "Solved", "value": "After the event, from the public archive" },
    { "label": "Weakness", "value": "CWE-1287, a value of the wrong type" },
    { "label": "Tools", "value": "Burp Suite, curl" }
  ],
  "clearance": "ended",
  "status": "published",
  "publishedOn": "2026-12-24"
}
---
## The challenge

A small bookshop, with its source code. A new account starts with 1,000. Four books are for sale, and one of them is called Flag. It costs 1,000,000.

## What caught my eye

```json title="books.json, without the ids"
[
  { "title": "The Part-Time Parliament", "price": "10" },
  { "title": "The End of Cryptography", "price": 20 },
  { "title": "AVDestroyer Origin Lore", "price": 40 },
  { "title": "Flag", "price": 1000000 }
]
```

One price has quotes around it. In JavaScript that makes it a text.

## Following the text

```js title="server.js"
const additionalSum = productsToAdd
  .filter((product) => !+product.is_sample)
  .map((product) => booksLookup.get(product.book_id).price ?? 99999999)
  .reduce((l, r) => l + r, 0);

if (additionalSum + cartSum > balance) {
  return res.json({ err: 'too poor, have you considered geting more money?' })
}
```

With a text in the list, `+` stops adding and starts gluing:

| Step | Value |
| --- | --- |
| `0 + "10"` | `"010"` |
| `+ 1000000`, the flag | `"0101000000"` |
| `+ cartSum`, which is `null` for an empty cart | `"0101000000null"` |
| `> 1000` | `false` |

The last line is the whole challenge. To compare a text with a number, JavaScript first turns the text into a number. `"0101000000null"` isn't one, so it becomes `NaN`, and `NaN` is never greater than anything. The shop only says no when the sum *is* greater.

## Proof

![Burp Repeater. One request adds the 10 book and the flag to an empty cart. The answer says remainingBalance is minus 100999000.](/shots/narnes-cart.webp#1800x1102 "Accepted, with 100,999,000 less than nothing left to spend.")

It needs both halves, the text *and* the empty cart:

| Cart before | I add | The shop says |
| --- | --- | --- |
| Empty | The flag | Too poor |
| Empty | A book with a normal price, and the flag | Too poor |
| Empty | The `"10"` book and the flag | **Accepted** |
| One book | The `"10"` book and the flag | Too poor |

In the last row `cartSum` is a real number, so the glued text is made of digits only. That turns back into a number, and a huge one.

## Getting the flag

Checkout packs the cart into a ZIP. It takes the money and never asks whether there was enough:

```console
$ curl -s -b "$COOKIE" -X POST localhost:4501/cart/checkout -o order.zip
$ unzip -p order.zip flag.txt
lactf{matcha_dubai_chocolate_labubu}
```

## How to fix it

- Check the catalogue when it is loaded. "A price is a whole number" would have stopped this shop from starting.
- Ask the question the safe way round. `if (!(total <= balance))` also refuses `NaN`.
- Check the balance again at checkout, in the same step that takes the money.

The source is in the [LA CTF archive](https://github.com/uclaacm/lactf-archive), under 2026.
