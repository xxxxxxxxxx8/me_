import 'server-only';
import type { Db } from './db.ts';
import { localHiddenWords, starterPosts, starterProjects, starterSettings } from './content.ts';

/** Fills a brand-new database once. It never touches a database that was seeded before. */
export async function seed(db: Db) {
  const done = await db.q(`select 1 from settings where key = 'seeded'`);
  if (done.length) return;
  // Lists show the newest first, so the first file goes in last.
  for (const p of (await starterPosts()).reverse()) {
    await db.q(
      `insert into posts (repo, slug, title, summary, body, tags, facts, clearance, notes, status, published_on)
       values ($1,$2,$3,$4,$5,$6,$7::jsonb,$8,$9,$10,$11::date) on conflict (repo, slug) do nothing`,
      [p.repo, p.slug, p.title, p.summary, p.body, p.tags, JSON.stringify(p.facts), p.clearance, p.notes, p.status, p.publishedOn],
    );
  }
  for (const p of await starterProjects()) {
    await db.q(`insert into projects (name, summary, body, stack, url, status, sort) values ($1,$2,$3,$4,$5,$6,$7)`, [
      p.name, p.summary, p.body, p.stack, p.url, p.status, p.sort,
    ]);
  }
  const put = `insert into settings (key, value) values ($1, $2::jsonb) on conflict (key) do nothing`;
  await db.q(put, ['site', JSON.stringify(await starterSettings())]);
  await db.q(put, ['hidden-words', JSON.stringify(await localHiddenWords())]);
  await db.q(put, ['seeded', JSON.stringify(new Date().toISOString())]);
}
