import type { Metadata } from 'next';
import Link from 'next/link';
import { requireAdmin } from '@/lib/auth';
import { adminPosts } from '@/lib/data';
import { REPOS } from '@/lib/repos';

export const metadata: Metadata = { title: 'Write-ups' };

export default async function Posts({ searchParams }: { searchParams: Promise<{ show?: string }> }) {
  await requireAdmin();
  const [all, { show }] = await Promise.all([adminPosts(), searchParams]);
  const posts = show === 'drafts' ? all.filter((p) => p.status === 'draft') : show === 'published' ? all.filter((p) => p.status === 'published') : all;
  const views = [['', `All ${all.length}`], ['published', 'Published'], ['drafts', 'Drafts']] as const;
  return (
    <>
      <div className="head"><h1>Write-ups</h1><Link className="btn is-main" href="/admin/posts/new">New write-up</Link></div>
      <nav className="switch" aria-label="Filter">
        {views.map(([key, label]) => <Link key={key} href={key ? `/admin/posts?show=${key}` : '/admin/posts'} aria-current={(show ?? '') === key ? 'true' : undefined}>{label}</Link>)}
      </nav>
      {posts.length ? (
        <div className="scroll" tabIndex={0} role="region" aria-label="Write-ups">
          <table className="grid">
            <thead><tr><th scope="col">Title</th><th scope="col">Shelf</th><th scope="col">State</th><th scope="col" className="wide">Published</th><th scope="col" className="wide">Last change</th></tr></thead>
            <tbody>
              {posts.map((p) => (
                <tr key={p.id}>
                  <td className="lead"><Link href={`/admin/posts/${p.id}`}>{p.title || 'Untitled draft'}</Link></td>
                  <td>{REPOS[p.repo].nav}</td>
                  <td><span className={`state${p.status === 'published' ? ' is-live' : ''}`}>{p.status === 'published' ? 'Published' : 'Draft'}</span></td>
                  <td className="wide">{p.publishedOn ?? ''}</td>
                  <td className="wide">{p.updatedAt.slice(0, 10)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : <p className="nothing">Nothing here. <Link href="/admin/posts/new">Start a write-up</Link></p>}
    </>
  );
}
