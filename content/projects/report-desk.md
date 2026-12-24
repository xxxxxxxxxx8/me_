---json
{
  "slug": "report-desk",
  "name": "Report desk",
  "group": "security",
  "summary": "A private place to write bug reports, send them, and follow them until somebody fixes the bug.",
  "stack": ["Python", "Django"],
  "url": "",
  "status": "published",
  "sort": 3
}
---
![A finished report with a green stamp that says accepted.](/shots/projects/report-desk.webp#1200x748 "A sample report. Once it is sent, the text can't change any more.")

It won't let a report go out half done: without a summary, steps and impact, it stays a draft. Once a report is sent, its text is locked, so my copy always matches what the company read.

A tool that stores unfixed bugs should have none of its own, and the tests try to break each of these rules:

- A report is looked up by number and owner together. Somebody else's report answers `404`, exactly like one that never existed.
- Owner and status can't be set through a form.
- Text is shown as plain text, under a policy that blocks inline scripts.
