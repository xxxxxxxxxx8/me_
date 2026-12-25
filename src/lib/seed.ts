import 'server-only';
import { localHiddenWords, starterPosts, starterProjects, starterSettings } from './content.ts';
import { sha256 } from './crypto.ts';
import type { Db } from './db.ts';
import { slugify } from './site.ts';
import type { Settings } from './types.ts';

/** What came from ./content last time: one mark for everything, one for each file, and the settings as they were. */
type State = { version: string; items: Record<string, string>; site: Settings };

const mark = (item: unknown) => sha256(JSON.stringify(item)).slice(0, 16);

/**
 * Brings ./content into the database, and does it again whenever those files change:
 * a new file is added, and a changed one replaces its copy. A file that is gone turns its copy into a draft.
 * Whatever you edited in the dashboard (rev above 1) stays yours, and what you deleted there stays deleted.
 * The files on the server carry no private notes, so a file without one leaves the note in the database alone.
 */
export async function seed(db: Db) {
  const [posts, projects, site] = await Promise.all([starterPosts(), starterProjects(), starterSettings()]);
  const version = mark([posts, projects, site]);
  const [row] = await db.q<{ value: State }>(`select value from settings where key = 'starter'`);
  if (row?.value.version === version) return;

  const items = { ...row?.value.items };
  const gone = new Set(Object.keys(items));
  /** New, changed, or nothing to do. */
  const look = (key: string, item: unknown): 'new' | 'changed' | null => {
    gone.delete(key);
    const [before, now] = [items[key], mark(item)];
    items[key] = now;
    return before === now ? null : before ? 'changed' : 'new';
  };

  // Lists show the newest first, so the first file goes in last.
  for (const p of posts.toReversed()) {
    const news = look(`post ${p.repo}/${p.slug}`, p);
    if (!news) continue;
    await db.q(
      `insert into posts (repo, slug, title, summary, body, tags, facts, clearance, notes, status, published_on)
       select $1::text, $2::text, $3::text, $4::text, $5::text, $6::text[], $7::jsonb, $8::text, $9::text, $10::text, $11::date
       where $12::boolean or exists (select 1 from posts where repo = $1::text and slug = $2::text)
       on conflict (repo, slug) do update set title = excluded.title, summary = excluded.summary, body = excluded.body, tags = excluded.tags,
         facts = excluded.facts, clearance = excluded.clearance, notes = coalesce(nullif(excluded.notes, ''), posts.notes), status = excluded.status,
         published_on = excluded.published_on, updated_at = now()
       where posts.rev = 1`,
      [p.repo, p.slug, p.title, p.summary, p.body, p.tags, JSON.stringify(p.facts), p.clearance, p.notes, p.status, p.publishedOn, news === 'new'],
    );
  }

  // Projects from before they had an address of their own.
  for (const p of await db.q<{ id: string; name: string }>(`select id::text, name from projects where slug = ''`)) {
    await db.q(`update projects p set slug = case when exists (select 1 from projects o where o.slug = $1) then p.id::text else $1 end where p.id = $2::uuid`, [slugify(p.name) || p.id, p.id]);
  }
  for (const p of projects) {
    const news = look(`project ${p.slug}`, p);
    if (!news) continue;
    await db.q(
      `insert into projects (slug, name, topic, summary, body, stack, url, status, sort)
       select $1::text, $2::text, $3::text, $4::text, $5::text, $6::text[], $7::text, $8::text, $9::int
       where $10::boolean or exists (select 1 from projects where slug = $1::text)
       on conflict (slug) where slug <> '' do update set name = excluded.name, topic = excluded.topic, summary = excluded.summary, body = excluded.body,
         stack = excluded.stack, url = excluded.url, status = excluded.status, sort = excluded.sort, updated_at = now()
       where projects.rev = 1`,
      [p.slug, p.name, p.group, p.summary, p.body, p.stack, p.url, p.status, p.sort, news === 'new'],
    );
  }

  for (const key of gone) {
    const [kind, address = ''] = key.split(' ');
    if (kind === 'post') await db.q(`update posts set status = 'draft', updated_at = now() where repo || '/' || slug = $1 and rev = 1 and status = 'published'`, [address]);
    else await db.q(`update projects set status = 'draft', updated_at = now() where slug = $1 and rev = 1 and status = 'published'`, [address]);
  }

  const put = `insert into settings (key, value) values ($1, $2::jsonb) on conflict (key) do nothing`;
  await db.q(put, ['site', JSON.stringify(site)]);
  await db.q(put, ['hidden-words', JSON.stringify(await localHiddenWords())]);
  // The settings follow the file only while they are exactly what the file said before.
  if (row) await db.q(`update settings set value = $1::jsonb, updated_at = now() where key = 'site' and value = $2::jsonb`, [JSON.stringify(site), JSON.stringify(row.value.site)]);
  await db.q(`insert into settings (key, value) values ('starter', $1::jsonb) on conflict (key) do update set value = excluded.value, updated_at = now()`, [
    JSON.stringify({ version, items, site } satisfies State),
  ]);
}
