import assert from 'node:assert/strict';
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import test, { after } from 'node:test';
import { PGlite } from '@electric-sql/pglite';

// The starter content is read from the current folder, so this test brings its own.
const settings = JSON.parse(readFileSync('content/settings.json', 'utf8'));
const dir = mkdtempSync(path.join(tmpdir(), 'seed-'));
after(() => rmSync(dir, { recursive: true, force: true }));
for (const folder of ['posts', 'projects']) mkdirSync(path.join(dir, 'content', folder), { recursive: true });
process.chdir(dir);

const put = (file: string, head: object, body: string) => writeFileSync(`content/${file}.md`, `---json\n${JSON.stringify(head)}\n---\n${body}\n`);
const post = (slug: string, body: string) => put(`posts/${slug}`, { repo: 'ctf', slug, title: slug, status: 'published', publishedOn: '2026-01-02' }, body);
const project = (slug: string, body: string) => put(`projects/${slug}`, { slug, name: slug, group: 'web', status: 'published' }, body);
const site = (lead: string) => writeFileSync('content/settings.json', JSON.stringify({ ...settings, lead }));

const { SCHEMA } = await import('../src/lib/schema.ts');
const { seed } = await import('../src/lib/seed.ts');

async function open(before: string[] = []) {
  const lite = await PGlite.create();
  const db = { q: async <T,>(sql: string, params: unknown[] = []) => (await lite.query<T>(sql, params)).rows };
  for (const statement of [...before, ...SCHEMA]) await lite.exec(statement);
  const list = async (table: 'posts' | 'projects') =>
    Object.fromEntries((await db.q<{ slug: string; body: string; status: string }>(`select slug, body, status from ${table}`)).map((r) => [r.slug, `${r.status} ${r.body.trim()}`]));
  const lead = async () => (await db.q<{ lead: string }>(`select value->>'lead' as lead from settings where key = 'site'`))[0]!.lead;
  return { db, list, lead };
}

test('starter content follows the files, but never touches your own edits', async () => {
  for (const slug of ['same', 'grows', 'edited', 'deleted', 'gone']) { post(slug, 'one'); project(slug, 'one'); }
  site('first');
  const { db, list, lead } = await open();
  await seed(db);
  const all = { same: 'published one', grows: 'published one', edited: 'published one', deleted: 'published one', gone: 'published one' };
  assert.deepEqual([await list('posts'), await list('projects'), await lead()], [all, all, 'first']);

  // In the dashboard: one is edited, one is deleted.
  for (const table of ['posts', 'projects']) {
    await db.q(`update ${table} set body = 'mine', rev = rev + 1 where slug = 'edited'`);
    await db.q(`delete from ${table} where slug = 'deleted'`);
  }
  await seed(db);
  assert.equal((await list('posts')).edited, 'published mine', 'nothing happens while the files stay the same');

  // In the files: three change, one goes away, one is new.
  for (const slug of ['grows', 'edited', 'deleted', 'fresh']) { post(slug, 'two'); project(slug, 'two'); }
  for (const folder of ['posts', 'projects']) rmSync(`content/${folder}/gone.md`);
  site('second');
  await seed(db);
  const later = { same: 'published one', grows: 'published two', edited: 'published mine', gone: 'draft one', fresh: 'published two' };
  assert.deepEqual([await list('posts'), await list('projects'), await lead()], [later, later, 'second']);

  // Settings you changed yourself stay, too.
  await db.q(`update settings set value = value || '{"lead":"mine"}' where key = 'site'`);
  site('third');
  await seed(db);
  assert.equal(await lead(), 'mine');
});

test('a changed file without a private note keeps the note in the database', async () => {
  for (const folder of ['posts', 'projects']) rmSync(`content/${folder}`, { recursive: true });
  for (const folder of ['posts', 'projects']) mkdirSync(`content/${folder}`);
  post('kept', 'one');
  post('renewed', 'one');
  writeFileSync('content/notes.json', JSON.stringify({ 'ctf/kept': 'first', 'ctf/renewed': 'first' }));
  site('first');
  const { db, list } = await open();
  await seed(db);
  const notes = async () => Object.fromEntries((await db.q<{ slug: string; notes: string }>('select slug, notes from posts')).map((r) => [r.slug, r.notes]));
  assert.deepEqual(await notes(), { kept: 'first', renewed: 'first' });

  writeFileSync('content/notes.json', JSON.stringify({ 'ctf/renewed': 'second' }));
  post('kept', 'two');
  await seed(db);
  assert.deepEqual([await list('posts'), await notes()], [{ kept: 'published two', renewed: 'published one' }, { kept: 'first', renewed: 'second' }]);
  rmSync('content/notes.json');
  await seed(db);
  assert.deepEqual(await notes(), { kept: 'first', renewed: 'second' });
});

test('a database from before projects had addresses is brought up to date', async () => {
  for (const folder of ['posts', 'projects']) rmSync(`content/${folder}`, { recursive: true });
  for (const folder of ['posts', 'projects']) mkdirSync(`content/${folder}`);
  for (const slug of ['grows', 'fresh']) project(slug, 'two');
  site('first');
  const { db, list } = await open([
    `create table projects (id uuid primary key default gen_random_uuid(), name text not null, summary text not null default '', body text not null default '',
     stack text[] not null default '{}', url text not null default '', status text not null default 'draft', sort int not null default 0, updated_at timestamptz not null default now())`,
    `insert into projects (name, body, status) values ('Grows', 'old', 'published'), ('My own tool', 'kept', 'published'), ('My own tool', 'twin', 'draft')`,
  ]);
  await seed(db);
  const { grows, fresh, 'my-own-tool': own, ...rest } = await list('projects');
  assert.deepEqual([grows, fresh, own], ['published two', 'published two', 'published kept']);
  assert.deepEqual(Object.values(rest), ['draft twin'], 'the second of two equal names keeps its own row');
});
