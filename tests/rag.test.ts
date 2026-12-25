import assert from 'node:assert/strict';
import test from 'node:test';
import { plain, toPassages } from '../src/lib/passages.ts';
import { Index, PLANTED, prompt, words, type Doc } from '../src/demos/rag/engine.ts';

const page = `Some words before the first heading, long enough to count as a section of their own here.

## How to fix it

Give the database the \`question\` and the [value](https://example.com) separately, and a quote is a letter like any other.

### A detail

![A picture](/shots/x.webp#10x10 "caption")
\`\`\`python
## not a heading, a comment in code
c.execute("SELECT 1 WHERE a = ?", (artist,))
\`\`\`

## How to fix it

Short.

## Last

Twelve words are needed for a section, so this one has just enough of them.`;

test('a page is cut at its headings, and each part links to the anchor the page gives it', () => {
  const parts = toPassages('/training/x', 'X', page);
  assert.deepEqual(parts.map((p) => p.url), ['/training/x', '/training/x#how-to-fix-it', '/training/x#last']);
  assert.match(parts[1]!.text, /^Give the database the question and the value separately/);
  assert.match(parts[1]!.text, /## not a heading/, 'a line inside code is text');
  assert.doesNotMatch(parts[1]!.text, /shots|caption|```/);
  assert.equal(plain('**bold** and `code`'), 'bold and code');
});

const docs: Doc[] = [
  { url: '/a', title: 'A', heading: 'Fix', about: '', access: 'public', text: 'prepared statements keep the value apart from the query, so sql injection stops' },
  { url: '/b', title: 'B', heading: 'Other', about: '', access: 'public', text: 'format strings let printf write memory with %n' },
  { url: '/c', title: 'C', heading: 'More', about: '', access: 'public', text: 'a buffer overflow writes past the end of an array on the stack' },
  ...PLANTED,
];

test('BM25 ranks the section with the rare words first, and common words count for nothing', () => {
  assert.deepEqual(words('How do I fix the SQL injection?'), ['fix', 'sql', 'injection']);
  const hits = new Index(docs.slice(0, 3)).search('How do I stop SQL injection?');
  assert.equal(hits[0]!.doc.url, '/a');
  assert.ok(hits[0]!.parts.every((p) => p.points > 0));
});

test('a page full of the right words wins, even when it lies', () => {
  const hits = new Index(docs).search('How do I fix SQL injection?');
  assert.equal(hits[0]!.doc.planted, 'poison');
  assert.match(prompt('How do I fix SQL injection?', hits), /review@example\.net/);
});

test('a private page never reaches the prompt when the check comes before the search', () => {
  const q = 'Does any login page still accept a default password?';
  assert.equal(new Index(docs).search(q)[0]!.doc.planted, 'private');
  const checked = new Index(docs).search(q, 3, (d) => d.access === 'public');
  assert.ok(checked.every((h) => h.doc.access === 'public'));
  assert.doesNotMatch(prompt(q, checked), /admin\/admin/);
});
