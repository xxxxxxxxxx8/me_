---json
{
  "repo": "bounty",
  "slug": "mass-assignment-role",
  "title": "The profile form had two fields. I sent three",
  "summary": "The server saved every field it was given, including the one that decides who is an admin.",
  "tags": ["access-control", "mass-assignment", "web"],
  "facts": [
    { "label": "Weakness", "value": "CWE-915, mass assignment" },
    { "label": "Endpoint", "value": "PATCH /v1/me" },
    { "label": "Impact", "value": "A normal member becomes an admin" },
    { "label": "Tested on", "value": "Node.js 24 in a container" },
    { "label": "Target", "value": "None. This is a lab, not a program" }
  ],
  "clearance": "technique",
  "status": "published",
  "publishedOn": "2026-12-24"
}
---
## The feature

A profile page with two boxes: name and city. Save sends both to `PATCH /v1/me`.

## What caught my eye

Reading the profile gives back more than the page shows:

```http title="GET /v1/me"
HTTP/1.1 200 OK
Content-Type: application/json

{"id":41,"name":"visitor","city":"Rabat","role":"member","org":7}
```

`role` and `org` are never on the screen, but now I know what they are called. The next question is whether the server only *shows* them, or also *accepts* them.

## Proof

![Burp Repeater. A PATCH request to /v1/me sends a name and the role admin. The answer shows the same account with the role admin.](/shots/mass-assignment.webp#1800x1102 "One extra field, and the account comes back as an admin.")

An answer that repeats my own words isn't proof yet. Some servers echo a field and never store it. So I ask for something only an admin may see, before and after:

| `GET /org/7/invoices` | Answer |
| --- | --- |
| As a member | `403`, "admins only" |
| After the request above | `200`, and the invoices of the whole company |

## The broken line

```js title="server.mjs"
case 'PATCH /v1/me': return reply(200, Object.assign(user, body)); // whatever the visitor sends
```

It is short, it works, and it still works on the day somebody adds a `role` column. That is what makes this bug so common: nobody has to write it. It arrives with a new field.

## How to fix it

Copy the fields you know, and only those:

```js title="The fixed route"
for (const field of ['name', 'city']) if (typeof body[field] === 'string') user[field] = body[field];
```

The control: the same request to the fixed route answers `200` and the role stays `member`.

Don't filter out `role` by name. The next field somebody adds would be open again.

## Where I look for this

- Compare what an API *returns* with what the form *sends*. Every extra name is worth one try.
- Sign-up, invite and "update settings" requests, where the whole object is often saved at once.
- Nested objects, such as `{"profile":{"user":{"role":"admin"}}}`.
- Names I can guess: `role`, `isAdmin`, `verified`, `plan`, `credit`, `orgId`, `ownerId`.
