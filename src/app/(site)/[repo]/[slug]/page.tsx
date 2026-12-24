import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { Facts } from '@/components/facts';
import { PackageLine, PostList } from '@/components/post-row';
import { ReadBeacon } from '@/components/read-mark';
import { getPublished, getSettings, listPublished } from '@/lib/data';
import { renderMarkdown } from '@/lib/markdown';
import { isRepo, REPOS } from '@/lib/repos';
import { longDate, minutes } from '@/lib/site';

type Props = { params: Promise<{ repo: string; slug: string }> };

async function load(params: Props['params']) {
  const { repo, slug } = await params;
  return isRepo(repo) ? getPublished(repo, slug) : null;
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const [post, { handle }] = await Promise.all([load(params), getSettings()]);
  if (!post) return {};
  const url = `/${post.repo}/${post.slug}`;
  return {
    title: post.title,
    description: post.summary,
    alternates: { canonical: url },
    openGraph: {
      type: 'article', url, title: post.title, description: post.summary, siteName: handle,
      publishedTime: post.publishedOn, modifiedTime: post.updatedAt, tags: post.tags, images: [`/og${url}`],
    },
  };
}

export default async function PostPage({ params }: Props) {
  const post = await load(params);
  if (!post) notFound();
  const [{ content, toc }, all] = await Promise.all([renderMarkdown(post.body), listPublished()]);
  const id = `${post.repo}/${post.slug}`;
  const related = all
    .filter((p) => `${p.repo}/${p.slug}` !== id)
    .map((p) => ({ p, score: p.tags.filter((t) => post.tags.includes(t)).length * 2 + (p.repo === post.repo ? 1 : 0) }))
    .filter((r) => r.score > 0)
    .sort((a, b) => b.score - a.score)
    .slice(0, 3)
    .map((r) => r.p);

  return (
    <article className="post">
      <ReadBeacon id={id} />
      <header className="post-head">
        <PackageLine post={post} />
        <h1>{post.title}</h1>
        <p>{post.summary}</p>
      </header>
      <div className="post-grid">
        <aside className="post-side" aria-label="Details">
          <Facts
            items={[
              ...post.facts,
              { label: 'Published', value: <time dateTime={post.publishedOn}>{longDate(post.publishedOn)}</time> },
              { label: 'Reading time', value: `${minutes(post.words)} min` },
            ]}
          />
          {toc.length > 2 ? (
            <nav className="toc" aria-label="On this page">
              <ol>{toc.map((t) => <li key={t.id}><a href={`#${t.id}`}>{t.text}</a></li>)}</ol>
            </nav>
          ) : null}
        </aside>
        <div className="prose">{content}</div>
      </div>
      <footer className="post-foot">
        <p>Found a mistake, or a cleaner way in? <Link href="/contact">Tell me</Link> and I will fix the page.</p>
        {related.length ? (
          <section aria-labelledby="related">
            <h2 id="related">Read next</h2>
            <PostList posts={related} />
          </section>
        ) : null}
        <p><Link href={`/${post.repo}`}>All of {REPOS[post.repo].name}</Link></p>
      </footer>
    </article>
  );
}
