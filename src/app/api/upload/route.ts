import sharp from 'sharp';
import { isAdmin } from '@/lib/auth';
import { sha256 } from '@/lib/crypto';
import { getDb } from '@/lib/db';

const MAX = 4_400_000; // Vercel stops request bodies at 4.5 MB; the dashboard shrinks pictures before that.
const fail = (status: number, error: string) => Response.json({ error }, { status });

/** Decides by content, not by name. SVG is refused: it can carry scripts. */
function kind(b: Buffer): 'jpeg' | 'png' | 'gif' | 'webp' | 'avif' | null {
  const text = (from: number, to: number) => b.toString('latin1', from, to);
  if (b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff) return 'jpeg';
  if (text(0, 8) === '\x89PNG\r\n\x1a\n') return 'png';
  if (text(0, 4) === 'GIF8') return 'gif';
  if (text(0, 4) === 'RIFF' && text(8, 12) === 'WEBP') return 'webp';
  if (text(4, 8) === 'ftyp' && /avif|avis/.test(text(8, 32))) return 'avif';
  return null;
}

export async function POST(request: Request) {
  if (!(await isAdmin())) return fail(401, 'Sign in again, then retry the upload.');
  if (request.headers.get('sec-fetch-site') !== 'same-origin') return fail(403, 'Uploads only work from the dashboard.');
  if (Number(request.headers.get('content-length')) > MAX) return fail(413, 'This picture is over 4.4 MB. Make it smaller first.');

  const input = Buffer.from(await request.arrayBuffer());
  if (input.length > MAX) return fail(413, 'This picture is over 4.4 MB. Make it smaller first.');
  if (!kind(input)) return fail(415, 'Use a PNG, JPEG, WebP, AVIF or GIF picture.');

  let output: Buffer, width: number, height: number;
  try {
    // Re-encoding drops everything that is not pixels: location, camera, comments, hidden thumbnails.
    const result = await sharp(input, { limitInputPixels: 50_000_000 })
      .rotate()
      .resize({ width: 2000, height: 6000, fit: 'inside', withoutEnlargement: true })
      .webp({ quality: 88, smartSubsample: true })
      .toBuffer({ resolveWithObject: true });
    output = result.data;
    ({ width, height } = result.info);
  } catch {
    return fail(415, 'This file is damaged or is not really a picture.');
  }

  const name = decodeURIComponent(request.headers.get('x-file-name') ?? '').replace(/[^\p{L}\p{N} ._-]/gu, '').slice(0, 100) || 'picture';
  const db = await getDb();
  const [row] = await db.q<{ id: string; name: string; width: number; height: number }>(
    `insert into media (name, mime, width, height, bytes, sha256, data) values ($1, 'image/webp', $2, $3, $4, $5, $6)
     on conflict (sha256) do update set name = media.name returning id::text, name, width, height`,
    [name, width, height, output.length, sha256(output), output],
  );
  return Response.json({ ...row, url: `/media/${row!.id}#${width}x${height}` });
}
