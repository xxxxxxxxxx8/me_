---json
{
  "repo": "bounty",
  "slug": "xxe-invoice-upload",
  "title": "The invoice that read a file on the server",
  "summary": "LIBXML_NOENT sounds like it switches entities off. It does the opposite, and an uploaded invoice came back with the database password in it.",
  "tags": ["xxe", "parsers", "web"],
  "facts": [
    { "label": "Weakness", "value": "CWE-611, XML external entities" },
    { "label": "Endpoint", "value": "POST /v1/invoice" },
    { "label": "Impact", "value": "Reads files the web server can read" },
    { "label": "Tested on", "value": "PHP 8.4.29 in a container" },
    { "label": "Target", "value": "None. This is a lab, not a program" }
  ],
  "clearance": "technique",
  "status": "published",
  "publishedOn": "2026-12-24"
}
---
## The feature

Suppliers send their invoices as XML. The server reads two fields and repeats them: the number and the customer.

That repeat matters. Anything I can put inside the customer field comes back to me.

## Proof

XML lets a document define its own shortcuts, called entities. A shortcut can also point at a file, and then the parser goes and fetches it:

![Burp Repeater. The invoice defines an entity named x that points at file:///lab/config.ini and uses it as the customer. The answer lists a database user and password.](/shots/xxe-invoice.webp#1800x1102 "The customer's name is now the server's config file.")

On a real target I ask for something harmless that proves the same, such as `/etc/hostname`.

## The broken line

```php title="index.php"
$flags = ['/v1/invoice' => LIBXML_NOENT, '/v2/invoice' => LIBXML_NONET][$_SERVER['REQUEST_URI']] ?? null;
```

`LIBXML_NOENT` reads like "no entities". It means the reverse: replace every entity with its content, so that none are *left*. PHP has been safe against this attack by default for years. This one flag brings it back.

## The controls

| Customer field in the invoice | With `LIBXML_NOENT` | With `LIBXML_NONET` |
| --- | --- | --- |
| Plain text | The text | The text |
| Entity with a fixed word | The word | The word |
| Entity that points at a file | **The file** | Empty |

The middle row is a handy first test. It touches no file, and it tells you that the parser accepts a `DOCTYPE` at all.

## How to fix it

- Leave `LIBXML_NOENT` out. `LIBXML_NONET` also keeps the parser off the network.
- An invoice has no need for a `DOCTYPE`. Refuse documents that bring one: `if ($doc->doctype) { … }`.
- Search your code for `NOENT`, and for `resolve_entities=True` in Python's lxml.

## Where I look for this

- Uploads that are XML under another name: `.docx`, `.xlsx`, `.svg`, SAML logins, sitemaps and feeds.
- JSON endpoints that also accept `Content-Type: application/xml`.
- Answers that repeat one of my fields. If none do, the bug may still be there, but the proof needs a server I control.
