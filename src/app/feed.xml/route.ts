import { getSettings, listPublished } from '@/lib/data';
import { siteUrl } from '@/lib/site';

export const dynamic = 'force-dynamic';

const xml = (s: string) => s.replace(/[<>&'"]/g, (c) => `&#${c.charCodeAt(0)};`).replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f]/g, '');

export async function GET() {
  const [{ handle, lead }, posts] = await Promise.all([getSettings(), listPublished()]);
  const base = siteUrl();
  const items = posts.slice(0, 30).map((p) => `
    <item>
      <title>${xml(p.title)}</title>
      <link>${base}/${p.repo}/${p.slug}</link>
      <guid>${base}/${p.repo}/${p.slug}</guid>
      <pubDate>${new Date(`${p.publishedOn}T00:00:00Z`).toUTCString()}</pubDate>
      <description>${xml(p.summary)}</description>
${p.tags.map((t) => `      <category>${xml(t)}</category>`).join('\n')}
    </item>`).join('');
  const body = `<?xml version="1.0" encoding="utf-8"?>
<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom">
  <channel>
    <title>${xml(handle)}</title>
    <link>${base}</link>
    <description>${xml(lead)}</description>
    <language>en</language>
    <atom:link href="${base}/feed.xml" rel="self" type="application/rss+xml"/>${items}
  </channel>
</rss>
`;
  return new Response(body, { headers: { 'content-type': 'application/rss+xml; charset=utf-8', 'cache-control': 'public, max-age=600' } });
}
