---json
{
  "slug": "site-crawler",
  "name": "Site crawler",
  "group": "web",
  "summary": "Give it an address, and it walks through the site and writes down the links, email addresses and phone numbers it finds.",
  "stack": ["Python", "httpx", "Playwright"],
  "url": "",
  "status": "published",
  "sort": 60
}
---
- It loads a few pages at a time and waits in between, to stay polite.
- A checkpoint file remembers which pages are done, so a stopped crawl can continue.
- A page that only answers a real browser is opened in Chromium.
- The result is JSON or CSV.

A small Chrome extension does the same for the one page you are looking at.
