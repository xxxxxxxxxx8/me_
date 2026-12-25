import 'server-only';
import { unstable_cache } from 'next/cache';
import { starterPosts, starterProjects, starterSettings } from './content.ts';
import { dbKey, dbMode, getDb } from './db.ts';
import type { Repo } from './repos.ts';
import type { Media, Message, Post, Project, PublicPost, Settings } from './types.ts';
import { toPassages, type Passage } from './passages.ts';
import { firstImage } from './urls.ts';

export const CONTENT_TAG = 'content';

/**
 * The cache outlives a deployment, and a rebuild on your own computer. So the key names the deployment, or this
 * run of the server, and the database. Old pages then never meet new code or new starter content.
 */
const SCOPE = [process.env.VERCEL_DEPLOYMENT_ID ?? String(performance.timeOrigin), dbKey];
const cached = <A extends unknown[], T>(name: string, fn: (...args: A) => Promise<T>) =>
  process.env.NODE_ENV === 'development' ? fn : unstable_cache(fn, [name, ...SCOPE], { tags: [CONTENT_TAG], revalidate: 3600 });

const wordCount = (s: string) => s.split(/\s+/).filter(Boolean).length;
const DAY = `to_char(published_on, 'YYYY-MM-DD')`;
const iso = (column: string) => `to_char(${column} at time zone 'utc', 'YYYY-MM-DD"T"HH24:MI:SS"Z"')`;

/* ---------- public ---------- */

export type PostCard = Omit<PublicPost, 'body'> & { words: number; shot: string };

/** What a list needs to know about a write-up: everything but the text itself. */
const card = ({ body, ...post }: PublicPost): PostCard => ({ ...post, words: wordCount(body), shot: firstImage(body) });

export const listPublished = cached('published', async (): Promise<PostCard[]> => {
  if (dbMode === 'readonly') {
    return (await starterPosts())
      .filter((p) => p.status === 'published' && p.publishedOn)
      .sort((a, b) => b.publishedOn!.localeCompare(a.publishedOn!))
      .map(({ repo, slug, title, summary, body, tags, facts, publishedOn }) =>
        card({ repo, slug, title, summary, body, tags, facts, publishedOn: publishedOn!, updatedAt: `${publishedOn}T00:00:00Z` }));
  }
  const db = await getDb();
  const rows = await db.q<PublicPost>(
    `select repo, slug, title, summary, body, tags, facts, ${DAY} as "publishedOn", ${iso('updated_at')} as "updatedAt"
     from posts where status = 'published' and published_on is not null
     order by published_on desc, created_at desc`,
  );
  return rows.map(card);
});

export const getPublished = cached('post', async (repo: Repo, slug: string): Promise<(PublicPost & { words: number }) | null> => {
  if (dbMode === 'readonly') {
    const listed = (await listPublished()).find((p) => p.repo === repo && p.slug === slug);
    const full = (await starterPosts()).find((p) => p.repo === repo && p.slug === slug);
    return listed && full ? { ...listed, body: full.body } : null;
  }
  const db = await getDb();
  const [row] = await db.q<PublicPost>(
    `select repo, slug, title, summary, body, tags, facts, ${DAY} as "publishedOn", ${iso('updated_at')} as "updatedAt"
     from posts where status = 'published' and published_on is not null and repo = $1 and slug = $2`,
    [repo, slug],
  );
  return row ? { ...row, words: wordCount(row.body) } : null;
});

const PROJECT = `id::text, slug, name, topic as "group", summary, body, stack, url, status, sort`;

export type ProjectCard = Pick<Project, 'slug' | 'name' | 'group' | 'summary' | 'stack'> & { shot: string; live: boolean };

export const listProjects = cached('projects', async (): Promise<ProjectCard[]> => {
  const all = dbMode === 'readonly'
    ? (await starterProjects()).filter((p) => p.status === 'published')
    : await (await getDb()).q<Project>(`select ${PROJECT} from projects where status = 'published' order by sort, name`);
  return all.map(({ slug, name, group, summary, stack, body }) => ({ slug, name, group, summary, stack, shot: firstImage(body), live: /^```demo$/m.test(body) }));
});

export const getProject = cached('project', async (slug: string): Promise<Omit<Project, 'id'> | null> => {
  if (dbMode === 'readonly') return (await starterProjects()).find((p) => p.status === 'published' && p.slug === slug) ?? null;
  const [row] = await (await getDb()).q<Project>(`select ${PROJECT} from projects where status = 'published' and slug = $1`, [slug]);
  return row ?? null;
});

/** Every section of every published write-up and project, as plain text: what the question-answering demo searches. */
export const listPassages = cached('passages', async (): Promise<Passage[]> => {
  const pages: { url: string; title: string; body: string; about: string[] }[] = [];
  const facts = (list: { value: string }[]) => list.map((f) => f.value);
  if (dbMode === 'readonly') {
    for (const p of await starterPosts()) if (p.status === 'published' && p.publishedOn) pages.push({ url: `/${p.repo}/${p.slug}`, title: p.title, body: p.body, about: [...p.tags, ...facts(p.facts)] });
    for (const p of await starterProjects()) if (p.status === 'published') pages.push({ url: `/projects/${p.slug}`, title: p.name, body: p.body, about: p.stack });
  } else {
    const db = await getDb();
    for (const p of await db.q<{ repo: string; slug: string; title: string; body: string; tags: string[]; facts: { value: string }[] }>(
      `select repo, slug, title, body, tags, facts from posts where status = 'published' and published_on is not null order by published_on desc`,
    )) pages.push({ url: `/${p.repo}/${p.slug}`, title: p.title, body: p.body, about: [...p.tags, ...facts(p.facts)] });
    for (const p of await db.q<{ slug: string; name: string; body: string; stack: string[] }>(`select slug, name, body, stack from projects where status = 'published' order by sort, name`)) {
      pages.push({ url: `/projects/${p.slug}`, title: p.name, body: p.body, about: p.stack });
    }
  }
  return pages.flatMap((p) => toPassages(p.url, p.title, p.body, p.about));
});

async function readSettings(): Promise<Settings> {
  const base = await starterSettings();
  if (dbMode === 'readonly') return base;
  const db = await getDb();
  const [row] = await db.q<{ value: Partial<Settings> }>(`select value from settings where key = 'site'`);
  return { ...base, ...row?.value };
}
export const getSettings = cached('settings', readSettings);

/* ---------- admin (never cached; callers must check the session first) ---------- */

const POST = `id::text, repo, slug, title, summary, body, tags, facts, clearance, notes, status, rev, ${DAY} as "publishedOn", ${iso('updated_at')} as "updatedAt"`;

export const adminSettings = readSettings;
export const adminPosts = async () => (await getDb()).q<Post>(`select ${POST} from posts order by updated_at desc`);
export const adminPost = async (id: string) => (await (await getDb()).q<Post>(`select ${POST} from posts where id::text = $1`, [id]))[0];
export const adminProjects = async () =>
  (await getDb()).q<Project>(`select ${PROJECT} from projects order by sort, name`);
export const adminProject = async (id: string) =>
  (await (await getDb()).q<Project>(`select ${PROJECT} from projects where id::text = $1`, [id]))[0];
export const adminMedia = async () =>
  (await getDb()).q<Media & { used: boolean }>(
    `select m.id::text, m.name, m.width, m.height, m.bytes, ${iso('m.created_at')} as "createdAt",
            exists (select 1 from posts p where p.body like '%/media/' || m.id::text || '%')
            or exists (select 1 from projects j where j.body like '%/media/' || m.id::text || '%')
            or exists (select 1 from settings s where s.key = 'site' and s.value::text like '%' || m.id::text || '%') as used
     from media m order by m.created_at desc`,
  );
export const adminMessages = async () =>
  (await getDb()).q<Message>(
    `select id::text, reply_to as "replyTo", body, ${iso('created_at')} as "createdAt", ${iso('read_at')} as "readAt" from messages order by created_at desc limit 200`,
  );

export async function hiddenWords(): Promise<string[]> {
  const [row] = await (await getDb()).q<{ value: string[] }>(`select value from settings where key = 'hidden-words'`);
  return row?.value ?? [];
}

export async function overview() {
  const db = await getDb();
  const [counts, reads, top, signIns] = await Promise.all([
    db.q<{ published: number; drafts: number; unread: number; failed: number }>(
      `select (select count(*)::int from posts where status = 'published') as published,
              (select count(*)::int from posts where status = 'draft') as drafts,
              (select count(*)::int from messages where read_at is null) as unread,
              (select count(*)::int from sign_ins where not ok and at > now() - interval '24 hours') as failed`,
    ),
    db.q<{ day: string; n: number }>(
      `select to_char(d, 'YYYY-MM-DD') as day, coalesce(sum(r.n), 0)::int as n
       from generate_series(current_date - 29, current_date, interval '1 day') d
       left join reads r on r.day = d::date group by d order by d`,
    ),
    db.q<{ path: string; n: number }>(
      `select path, sum(n)::int as n from reads where day > current_date - 30 group by path order by n desc, path limit 5`,
    ),
    db.q<{ at: string; ok: boolean; ip: string; agent: string }>(
      `select ${iso('at')} as at, ok, ip, agent from sign_ins order by sign_ins.at desc limit 6`,
    ),
  ]);
  return { ...counts[0]!, reads, top, signIns };
}
