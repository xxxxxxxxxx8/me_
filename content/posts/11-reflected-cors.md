---json
{
  "repo": "bounty",
  "slug": "when-reflected-cors-matters",
  "title": "When a reflected origin is worth reporting",
  "summary": "A server that repeats any Origin looks broken, yet the browser often hands over nothing. I tested nine setups to see which ones really leak.",
  "tags": ["cors", "cookies", "web"],
  "facts": [
    { "label": "Weakness", "value": "CWE-942, overly permissive cross-domain policy" },
    { "label": "Tested on", "value": "Chrome 156, Firefox ESR 140, and Kali's Chromium 150" },
    { "label": "Lab", "value": "Three hosts over TLS, one session cookie" },
    { "label": "Target", "value": "None. This is a lab, not a program" }
  ],
  "clearance": "technique",
  "status": "published",
  "publishedOn": "2026-12-24"
}
---
## The header everyone screenshots

```http title="The pattern"
GET /me HTTP/2
Origin: https://evil.example

HTTP/2 200
Access-Control-Allow-Origin: https://evil.example
Access-Control-Allow-Credentials: true
```

It looks terrible, and scanners love it. But these headers only say that the browser *may* show the response to `evil.example`. They don't say there is anything worth reading in it.

The real question is whether the victim's cookie travels with the request.

![Burp Repeater. The request comes from the origin evil.localhost and carries the victim's cookie. The answer allows that origin and contains the victim's API key.](/shots/reflected-cors.webp#1800x1102 "In Burp it always looks this bad, because I typed the cookie myself. In a browser, the browser decides.")

## The lab

- `api.shop.localhost` holds the session and answers `/me` with the user's data.
- `evil.localhost` is a different site.
- `blog.shop.localhost` is a sibling: a different origin, but the same site.

Everything runs over TLS, since a `SameSite=None` cookie must also be `Secure`. The attacking page calls `fetch('/me', { credentials: 'include' })` on the API and prints what it can read.

## Results

**Leaks** means the page read the victim's data. *Empty* means it read a response, but the logged-out one. *Blocked* means the browser refused to show it.

| The API answers with | Cookie | Attacking page | Chrome 156 | Firefox ESR 140 |
| --- | --- | --- | --- | --- |
| Reflected origin and credentials | `None` | Another site | **Leaks** | Empty |
| Reflected origin and credentials | `Lax` | Another site | Empty | Empty |
| Reflected origin and credentials | `Lax` | Sibling subdomain | **Leaks** | **Leaks** |
| `null` origin and credentials | `None` | Sandboxed frame | **Leaks** | Empty |
| Reflected origin, no credentials | `None` | Another site | Blocked | Blocked |
| `*` with credentials | `None` | Another site | Blocked | Blocked |
| `*` alone | `None` | Another site | Blocked | Blocked |

I also ran `Strict` in Chrome. It behaves like `Lax`: empty from another site, and it leaks from the sibling. Two subdomains are the *same site*, so neither setting holds the cookie back.

## Your test browser can hide a real bug

The first row gave me *empty* in Kali's own Chromium, while Google Chrome leaked. Same engine, same page.

The difference is one default. The packaged build blocks third-party cookies in a fresh profile, and Chrome doesn't. I switched that single setting in Kali's Chromium, ran the same request again, and it leaked.

So if you test CORS in the browser that came with your VM, a real finding can look dead. Firefox keeps third-party cookies apart by default as well, which is why its column looks calmer.

> [!TIP]
> Write the browser, its version and its cookie setting into the report. It answers the triager's first question, and it stops "cannot reproduce" from being the reply.

## What I check before I report

1. **Read `Set-Cookie`.** With `SameSite=None`, any other site will do. With `Lax` or `Strict`, I need a page on a sibling subdomain.
2. **Look for that sibling.** Script injection on a forgotten subdomain, a subdomain that can be taken over, or a host that serves users' own HTML. The CORS mistake turns a small bug there into account data.
3. **Check how the app signs its requests.** If it sends an `Authorization` header from script, the browser attaches nothing for me, and I read the logged-out answer.
4. **Show data, not headers.** The proof is a page on another origin that prints a private field of a test account I own.

If I can't do number four, I don't report it.

## How to fix it

- Compare `Origin` with an exact list. A check like `endsWith('shop.com')` also welcomes `evilshop.com`.
- Never allow the `null` origin. Any sandboxed frame can send it.
- Send `Access-Control-Allow-Credentials` only on routes that need it.
- Add `Vary: Origin`, so a cache doesn't hand one site's answer to another.
