import { isAdmin } from '@/lib/auth';
import { listPublished } from '@/lib/data';
import { dbMode, getDb } from '@/lib/db';
import { allow, clientIp } from '@/lib/throttle';

/** One anonymous read. No cookie, no address and no browser details are stored with it. */
export async function POST(request: Request) {
  const nothing = new Response(null, { status: 204 });
  if (dbMode === 'readonly') return nothing;
  const id = (await request.text()).slice(0, 200);
  if (!(await listPublished()).some((p) => `${p.repo}/${p.slug}` === id)) return nothing;
  if (await isAdmin()) return nothing;
  if (!(await allow('hit', await clientIp(), 60, 3600)).ok) return nothing;
  await (await getDb()).q(
    'insert into reads (day, path, n) values (current_date, $1, 1) on conflict (day, path) do update set n = reads.n + 1',
    [id],
  );
  return nothing;
}
