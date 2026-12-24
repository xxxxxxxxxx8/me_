---json
{
  "repo": "bounty",
  "slug": "command-injection-export",
  "title": "The export button that ran my command",
  "summary": "The server checked how the month started, never how it ended. One semicolon later, the export log carried the answer of my own command.",
  "tags": ["rce", "command-injection", "web"],
  "facts": [
    { "label": "Weakness", "value": "CWE-78, OS command injection" },
    { "label": "Endpoint", "value": "POST /v1/export" },
    { "label": "Impact", "value": "Commands on the server, as www-data" },
    { "label": "Tested on", "value": "Node.js 24 in a container" },
    { "label": "Target", "value": "None. This is a lab, not a program" }
  ],
  "clearance": "technique",
  "status": "published",
  "publishedOn": "2026-12-24"
}
---
## The feature

A shop lets its owner download a month of orders. The browser sends the month, the server packs the files and answers with a log.

```http title="A normal export"
POST /v1/export HTTP/1.1
Content-Type: application/json

{"month":"2026-11"}

HTTP/1.1 200 OK
Content-Type: application/json

{"month":"2026-11","log":["2026-11/","2026-11/orders.csv"]}
```

Look at the log. Those are the exact lines `tar -v` prints. When an answer looks like the output of a program, somebody had to start that program, and I want to know how my text got there.

## Two wrong months

| I send | I get |
| --- | --- |
| `2026-11` | `200` and the normal log |
| `26-11` | `422`, "month must look like 2026-11" |
| `2026-11x` | `200`, and `tar: 2026-11x: Cannot stat: No such file or directory` |

The first wrong month was stopped by the app. The second got through, and `tar` itself complained about it. So the check only looks at the start of the value, and whatever I add at the end reaches the command line.

## Proof

![Burp Repeater. The request sends the month 2026-11, then a semicolon and the command id. The log in the answer ends with uid=33(www-data).](/shots/rce-export.webp#1800x1102 "The last line of the log isn't from tar. It is the answer of id.")

The semicolon ends the `tar` command, and `id` runs right after it.

On a real target I stop there. `id` proves the bug, changes nothing and reads nobody's data.

## The broken lines

```js title="server.mjs"
if (!/^\d{4}-\d{2}/.test(month)) return reply(...wrong); // checks how it starts, not how it ends
exec(`tar -czvf export.tgz ${month}`, { cwd: dir }, done(month, reply));
```

It takes two mistakes. The pattern has no `$`, so anything may follow the month. And `exec` gives the whole line to a shell, so what follows can be a command.

## How to fix it

```js title="The fixed route"
if (!/^\d{4}-\d{2}$/.test(month)) return reply(...wrong);
execFile('tar', ['-czvf', 'export.tgz', '--', month], { cwd: dir }, done(month, reply)); // no shell at all
```

`execFile` starts `tar` directly and hands it the month as one argument. There is no shell left to read a semicolon, and `--` tells `tar` that what comes next is a name, never an option.

The control: the fixed route answers `422` to my request from the screenshot, and `2026-11` still exports.

> [!TIP]
> In Python and Ruby, `$` also accepts a line break at the end of the text. Use `\Z` in Python and `\z` in Ruby.

## Where I look for this

- **Exports, backups, thumbnails, PDF and video tools.** Calling a program is quicker than using a library, so people do.
- **Answers that quote a program.** File names, version numbers, `No such file or directory`.
- **Two wrong values with two different errors.** One was stopped at the door, the other got further.
- **No output at all?** Compare the time `; sleep 5` takes with `; sleep 0`.
