import type { Metadata } from 'next';
import Link from 'next/link';
import { PostList } from '@/components/post-row';
import { listPublished } from '@/lib/data';
import { CATEGORIES } from '@/lib/repos';

export const metadata: Metadata = { title: 'Write-ups', alternates: { canonical: '/writeups' } };

export default async function Writeups({ searchParams }: { searchParams: Promise<{ tag?: string | string[] }> }) {
  const [posts, query] = await Promise.all([listPublished(), searchParams]);
  const tag = typeof query.tag === 'string' ? query.tag : '';
  const counts = new Map<string, number>();
  for (const p of posts) for (const t of p.tags) counts.set(t, (counts.get(t) ?? 0) + 1);
  // A tag used once is found faster by search. The CTF categories always stay.
  const tags = [...counts].filter(([t, n]) => n > 1 || Object.hasOwn(CATEGORIES, t) || t === tag).sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]));
  const shown = tag ? posts.filter((p) => p.tags.includes(tag)) : posts;
  return (
    <div className="page">
      <header className="page-head">
        <h1>Write-ups</h1>
        <p>Every one has a lab or a live challenge behind it, a proof, and a control that shows the test was fair.</p>
      </header>
      {tags.length ? (
        <nav className="tags" aria-label="Filter by tag">
          <Link href="/writeups" aria-current={tag ? undefined : 'true'}>Everything</Link>
          {tags.map(([t, n]) => (
            <Link key={t} href={`/writeups?tag=${encodeURIComponent(t)}`} aria-current={t === tag ? 'true' : undefined}>
              {t} <span>{n}</span>
            </Link>
          ))}
        </nav>
      ) : null}
      {shown.length ? <PostList posts={shown} level={2} /> : (
        <p className="empty">Nothing is filed under &ldquo;{tag}&rdquo; yet. <Link href="/writeups">See everything</Link></p>
      )}
    </div>
  );
}
