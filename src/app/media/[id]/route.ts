import { isAdmin } from '@/lib/auth';
import { dbMode, getDb } from '@/lib/db';

const UUID = /^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/;

/** A picture is public only while something published uses it. Until then it needs the admin session. */
export async function GET(_: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const missing = new Response('Not found', { status: 404 });
  if (!UUID.test(id) || dbMode === 'readonly') return missing;
  const db = await getDb();
  const [row] = await db.q<{ data: Uint8Array; mime: string; open: boolean }>(
    `select data, mime,
       exists (select 1 from posts where status = 'published' and body like '%/media/' || $1 || '%')
       or exists (select 1 from projects where status = 'published' and body like '%/media/' || $1 || '%')
       or exists (select 1 from settings where key = 'site' and value ->> 'hero' = $1) as open
     from media where id = $1::uuid`,
    [id],
  );
  if (!row || (!row.open && !(await isAdmin()))) return missing;
  return new Response(new Uint8Array(row.data), {
    headers: {
      'content-type': row.mime,
      'content-disposition': 'inline',
      'content-security-policy': "default-src 'none'; sandbox",
      'cache-control': row.open ? 'public, max-age=300, s-maxage=300' : 'private, no-store',
    },
  });
}
