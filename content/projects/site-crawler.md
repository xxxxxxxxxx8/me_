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
![A terminal. The crawler walks through a small site with 11 pages. The first run finds 6 of them, the second one, with a higher limit, all 11. Below is what it wrote down: the page names with their email addresses and phone numbers.](/shots/projects/site-crawler.webp#1052x647 "A bike shop I made up for this test, on my own computer.")

- It loads three pages at a time and waits a moment before each one, to stay polite.
- From each page it follows only as many links as it loads at once. So the first run above missed five pages, and with `--concurrency 8` it found them all.
- A page that answers, but only shows a browser check, is opened again in Chromium. A page that refuses with an error such as 403 is given up at once.
- The result is JSON or CSV.

## What I would change

A checkpoint file remembers which pages are done, but not the ones still waiting. So a stopped crawl can't go on yet: started again, it finds nothing new. Saving the waiting list as well would fix that.

A small Chrome extension does the same for the one page you are looking at.
