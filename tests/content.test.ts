import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import test from 'node:test';
import sharp from 'sharp';
import { starterPosts, starterProjects, starterSettings } from '../src/lib/content.ts';
import { publishBlockers } from '../src/lib/opsec.ts';
import { GROUP_KEYS } from '../src/lib/repos.ts';
import { CORE, madeAt } from '../src/lib/school.ts';
import { slugify } from '../src/lib/site.ts';

const posts = await starterPosts();
const projects = await starterProjects();

test('every published starter post would pass its own publish check', () => {
  const published = posts.filter((p) => p.status === 'published');
  assert.ok(published.length >= 5);
  for (const p of published) {
    assert.deepEqual(publishBlockers(p, []).missing, [], p.slug);
    assert.match(p.publishedOn ?? '', /^\d{4}-\d\d-\d\d$/, p.slug);
  }
});

test('drafts carry a note that says what to confirm', () => {
  for (const p of posts.filter((x) => x.status === 'draft')) assert.match(p.notes, /confirm/i, p.slug);
});

// LA CTF and ImaginaryCTF publish their own flags after the event. The others below don't want theirs printed.
test('no flag that is still worth something is ever printed', () => {
  for (const p of posts) assert.doesNotMatch(p.body, /\b(INTIGRITI|THM|HTB|NACTF|FLAG)\{[^}…]{4,}\}/i, p.slug);
});

test('every 42 project with a page leads to one that exists', () => {
  const open = new Set(projects.filter((p) => p.status === 'published').map((p) => p.slug));
  const parts = CORE.flat();
  for (const p of parts) if (p.slug) assert.ok(open.has(p.slug), p.name);
  assert.equal(new Set(parts.map((p) => p.name)).size, parts.length);
  assert.deepEqual([madeAt('c-library'), madeAt('cpp-modules'), madeAt('rag-lab')], [
    { name: '42, circle 0', href: '/projects#42' }, { name: '42, circle 4 and 5', href: '/projects#42' }, null,
  ]);
});

test('addresses are unique and clean', () => {
  const urls = posts.map((p) => `${p.repo}/${p.slug}`);
  assert.equal(new Set(urls).size, urls.length);
  for (const p of posts) assert.equal(slugify(p.slug), p.slug);
});

test('links between posts point at published ones', () => {
  const live = new Set([...posts.filter((p) => p.status === 'published').map((p) => `/${p.repo}/${p.slug}`), ...projects.filter((p) => p.status === 'published').map((p) => `/projects/${p.slug}`)]);
  for (const p of [...posts, ...projects]) for (const [, href] of p.body.matchAll(/\]\((\/(?:bounty|cve|ctf|htb|training|projects)\/[^)#]+)/g)) assert.ok(live.has(href!), `${p.slug} links to ${href}`);
});

test('pictures exist, and have the size the text says', async () => {
  const texts = [...posts, ...projects].map((x) => x.body);
  const linked = texts.flatMap((t) => [...t.matchAll(/(!?)\[[^\]]*\]\((\/shots\/[\w./-]+)(?:#(\d+)x(\d+))?/g)]);
  assert.ok(linked.length > 20);
  await Promise.all(linked.map(async ([, shown, file, width, height]) => {
    const size = await sharp(`public${file}`).metadata();
    if (shown) assert.deepEqual([Number(width), Number(height)], [size.width, size.height], file);
  }));
});

test('private notes name lab files that exist', () => {
  for (const p of posts) for (const [file] of p.notes.matchAll(/labs\/[\w./-]*[\w-]/g)) assert.ok(existsSync(file), `${p.slug}: ${file}`);
});

test('every project has an address, a topic and a summary of its own', () => {
  for (const key of ['slug', 'name', 'summary', 'sort'] as const) assert.equal(new Set(projects.map((p) => p[key])).size, projects.length, key);
  for (const p of projects) {
    assert.equal(slugify(p.slug), p.slug);
    assert.ok(GROUP_KEYS.includes(p.group) && p.stack.length && p.summary.length > 20, p.slug);
  }
});

test('training write-ups name their platform', () => {
  for (const p of posts.filter((x) => x.repo === 'training')) assert.equal(p.facts[0]?.label, 'Platform', p.slug);
});

test('settings point at things that exist', async () => {
  const settings = await starterSettings();
  const tags = new Set(posts.filter((p) => p.status === 'published').flatMap((p) => p.tags));
  for (const f of settings.focus) assert.ok(tags.has(f.tag), `no published post carries "${f.tag}"`);
  const places = settings.team.results.map((r) => Number(r.place));
  assert.deepEqual(places, places.toSorted((a, b) => a - b), 'best places come first');
});
