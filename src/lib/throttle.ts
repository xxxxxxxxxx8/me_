import 'server-only';
import { headers } from 'next/headers';
import { sha256 } from './crypto.ts';
import { getDb } from './db.ts';

/** Vercel sets these headers itself, so a visitor cannot forge them there. */
export async function clientIp(): Promise<string> {
  const h = await headers();
  return h.get('x-real-ip') || h.get('x-forwarded-for')?.split(',')[0]?.trim() || 'local';
}

/** Fixed-window counter in the database, so it holds across serverless instances. */
export async function allow(name: string, who: string, limit: number, seconds: number) {
  const db = await getDb();
  const [row] = await db.q<{ hits: number; wait: number }>(
    `insert into throttle as t (key, hits, reset_at) values ($1, 1, now() + make_interval(secs => $2))
     on conflict (key) do update set
       hits = case when t.reset_at < now() then 1 else t.hits + 1 end,
       reset_at = case when t.reset_at < now() then now() + make_interval(secs => $2) else t.reset_at end
     returning hits, ceil(extract(epoch from reset_at - now()))::int as wait`,
    [`${name}:${sha256(who).slice(0, 32)}`, seconds],
  );
  return { ok: row!.hits <= limit, wait: row!.wait };
}

export async function clearThrottle(name: string, who: string) {
  const db = await getDb();
  await db.q('delete from throttle where key = $1 or reset_at < now()', [`${name}:${sha256(who).slice(0, 32)}`]);
}
