---json
{
  "slug": "forensics-workspace",
  "name": "Forensics workspace",
  "group": "security",
  "summary": "Takes a capture, a log or a disk image, keeps a verified copy, and writes down who touched it and when.",
  "stack": ["Python", "FastAPI", "SQLAlchemy", "YARA", "tshark"],
  "url": "",
  "status": "published",
  "sort": 2
}
---
![A case called Workstation 23, with twelve finished analysis jobs.](/shots/projects/forensics.webp#1360x606 "An invented case. The first steps ran in one click.")

Evidence is only worth something if you can show that nobody changed it:

- Every file is hashed with MD5 and SHA-256, copied, and hashed again. If the two don't match, the copy is thrown away.
- Each custody entry contains the hash of the entry before it, so a changed line breaks the chain.
- 16 modules do the first steps on the copy: timelines, YARA rules, network captures, Windows event logs, browser history, file carving and more.

It works offline and sends nothing anywhere.
