---json
{
  "repo": "cve",
  "slug": "ruby-saml-two-parsers",
  "title": "One document, two parsers",
  "summary": "ruby-saml read every login response with two XML parsers. One line of DTD is enough to make them see two different documents.",
  "tags": ["saml", "parsers", "n-day"],
  "facts": [
    { "label": "CVE", "value": "CVE-2025-25291 and CVE-2025-25292" },
    { "label": "Severity", "value": "Critical, 9.8" },
    { "label": "Affected", "value": "ruby-saml before 1.12.4, and 1.13.0 up to 1.18.0" },
    { "label": "Found by", "value": "ahacker1-securesaml and p-, as credited in the advisories" },
    { "label": "My part", "value": "Smallest test case for the disagreement" },
    { "label": "Tested on", "value": "Ruby 3.3.8, REXML 3.3.9, Nokogiri 1.19.1 with libxml2 2.15.3" }
  ],
  "clearance": "public",
  "status": "published",
  "publishedOn": "2026-12-24"
}
---
## Why two is one too many

A SAML response is an XML document that says who you are, with a signature to prove it. ruby-saml used two parsers on the way to checking that signature: REXML and Nokogiri.

That works as long as both see the same document. If they don't, the signature can be checked on one element while the login is read from another. The name for that is signature wrapping, and it ends with signing in as somebody else.

## The smallest disagreement I could build

A DTD can give an element default attributes. This one gives `<x>` a default namespace, twice:

```ruby title="differential.rb"
require 'rexml/document'
require 'nokogiri'

xml = <<~XML
  <!DOCTYPE r [ <!ATTLIST x xmlns CDATA "urn:one" xmlns CDATA "urn:two"> ]>
  <r><x/></r>
XML

puts "REXML     #{REXML::Document.new(xml).root.elements.to_a.first.namespace}"
puts "Nokogiri  #{Nokogiri::XML(xml).root.element_children.first.namespace.href}"
```

```console
$ ruby differential.rb
REXML     urn:two
Nokogiri  urn:one
```

Same bytes, two answers. The [XML 1.0 specification](https://www.w3.org/TR/xml/#attdecls) settles who is right: "the first declaration is binding and later declarations are ignored." Nokogiri keeps the first. REXML keeps the last.

## The controls

| Document | REXML | Nokogiri |
| --- | --- | --- |
| `urn:one`, then `urn:two` | `urn:two` | `urn:one` |
| Order swapped | `urn:one` | `urn:two` |
| `urn:one` twice | `urn:one` | `urn:one` |
| The two defaults in separate `ATTLIST` lines | No difference | No difference |

Swapping the order swaps both answers, so the parsers really do pick opposite ends. The last row was the first thing I tried, and it showed nothing. The duplicate has to sit inside one `ATTLIST`.

## From a toy to a login

This is not a working login bypass, and I'm not going to publish one. It shows the property the attack depends on.

The elements that matter in a SAML response, `Signature` and `Assertion`, are found by name *and namespace*. When two parsers disagree about a namespace, a search for `ds:Signature` finds an element in one tree and nothing, or something else, in the other. From there an attacker works on making each parser look at the part that suits them.

## How to look for this kind of bug

1. Find one input that two parsers read. In a Ruby project, look for files that mention both `REXML` and `Nokogiri`. The same idea works for URLs, JSON, HTTP headers and file names.
2. Write down which parser *checks* and which one *acts*. If it's the same one, move on.
3. Feed both the odd corners of the format: duplicate names, defaults, comments inside text, entities, mixed encodings.
4. Compare the results, then cut the input down until nothing more can go.

The last step is worth the time. A two-line test case is easier to believe, and to fix, than a page of XML.

## What to do about it

- Upgrade ruby-saml to 1.12.4, 1.18.0 or later. It is often pulled in by something else, such as omniauth-saml, so check the lock file and not only the Gemfile.
- In your own code, let one parser do everything. Have the signature check return the element it verified, and read the user from that element only.
- Refuse a SAML response that contains a `DOCTYPE`. It has no need for one.

## Sources

- [Advisory for CVE-2025-25291](https://github.com/advisories/GHSA-4vc4-m8qh-g8jm)
- [Advisory for CVE-2025-25292](https://github.com/advisories/GHSA-754f-8gm6-c4r2)
- [GitHub's own write-up of the full bypass](https://github.blog/security/sign-in-as-anyone-bypassing-saml-sso-authentication-with-parser-differentials/)
