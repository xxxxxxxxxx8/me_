---json
{
  "slug": "web-bug-lab",
  "name": "Web bug lab",
  "group": "security",
  "summary": "Six small features, each written twice: once with a classic security hole, once without.",
  "stack": ["Python", "Flask", "Pyodide", "pytest"],
  "url": "",
  "status": "published",
  "sort": 1
}
---
![The SQL injection page. The broken search has just handed over the API keys of two users.](/shots/projects/bug-lab.webp#1280x830 "One quote and a UNION, and the shop search hands over two API keys.")

Break the first version, throw the same attack at the second, then read both functions side by side to see which line made the difference. It covers SQL injection, stored cross-site scripting, broken access control, path traversal, request forgery and mass assignment.

- The tests fire every attack at both versions. It has to work on the broken one and fail on the fixed one.
- The whole lab also runs inside a browser tab. Python compiled to WebAssembly answers the requests, so there is no server to hurt.
