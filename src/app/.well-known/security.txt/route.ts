import { siteUrl } from '@/lib/site';

export const dynamic = 'force-dynamic';

/** RFC 9116. A bug hunter's own site should say where to send bugs. */
export function GET() {
  const base = siteUrl();
  const expires = new Date(Date.now() + 180 * 86_400_000).toISOString().replace(/\.\d+Z$/, 'Z');
  return new Response(`Contact: ${base}/contact\nExpires: ${expires}\nPreferred-Languages: en\nCanonical: ${base}/.well-known/security.txt\n`, {
    headers: { 'content-type': 'text/plain; charset=utf-8' },
  });
}
