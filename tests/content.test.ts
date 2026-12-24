import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import test from 'node:test';
import sharp from 'sharp';
import { starterPosts, starterProjects, starterSettings } from '../src/lib/content.ts';
import { publishBlockers } from '../src/lib/opsec.ts';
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

test('addresses are unique and clean', () => {
  const urls = posts.map((p) => `${p.repo}/${p.slug}`);
  assert.equal(new Set(urls).size, urls.length);
  for (const p of posts) assert.equal(slugify(p.slug), p.slug);
});

test('links between posts point at published ones', () => {
  const live = new Set(posts.filter((p) => p.status === 'published').map((p) => `/${p.repo}/${p.slug}`));
  for (const p of posts) for (const [, href] of p.body.matchAll(/\]\((\/(?:bounty|cve|ctf|htb)\/[^)#]+)/g)) assert.ok(live.has(href!), `${p.slug} links to ${href}`);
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

test('settings point at things that exist', async () => {
  const settings = await starterSettings();
  const tags = new Set(posts.filter((p) => p.status === 'published').flatMap((p) => p.tags));
  for (const f of settings.focus) assert.ok(tags.has(f.tag), `no published post carries "${f.tag}"`);
  assert.equal(new Set(projects.map((p) => p.sort)).size, projects.length);
  assert.equal(new Set(projects.map((p) => slugify(p.name))).size, projects.length);
  const places = settings.team.results.map((r) => Number(r.place));
  assert.deepEqual(places, places.toSorted((a, b) => a - b), 'best places come first');
});
